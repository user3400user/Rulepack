import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Uuid } from '@rulepack/db';
import { TrackedLLM } from '../llm/tracked.js';
import { loadRubric, rubricToSystemPrompt } from '../rubric/load.js';
import { validateEvidence, type ValidatedFinding } from './evidence-validator.js';
import {
  InventorySchema,
  RubricPassResultSchema,
  RankingResultSchema,
  type Inventory,
  type RankingResult,
  type RubricFinding,
} from './types.js';

/**
 * Three-pass review pipeline.
 *
 * Pass 1 (Haiku): Inventory .claude/ directory — deterministic enumeration.
 * Pass 2 (Sonnet, cached rubric): Rubric check — produces findings with evidence.
 * Pass 3 (Opus): Ranking + top-3 selection + score + code-diff generation.
 *
 * Between Pass 2 and Pass 3: hard evidence validation drops any hallucinated
 * findings before they see the ranking model.
 */

export interface ReviewInput {
  /** Concatenated content of .claude/ as a map {path: content}. */
  files: Map<string, string>;
  /** Optional metadata for logging. */
  sourceRef: string;
}

export interface ReviewOutput {
  inventory: Inventory;
  findings: ValidatedFinding[];
  validation_dropped: RubricFinding[];
  ranked: RankingResult;
  score: number;
  total_cost_usd: number;
}

export async function runReview(
  input: ReviewInput,
  ctx: {
    brandId: Uuid;
    reviewId: Uuid;
    supabase: SupabaseClient<Database>;
    llm?: TrackedLLM;
  },
): Promise<ReviewOutput> {
  const llm = ctx.llm ?? new TrackedLLM();

  const filesText = serializeFiles(input.files);

  // -------- Pass 1: Inventory (Haiku) --------
  const inventoryResult = await llm.complete<Inventory>(
    {
      task: 'inventory',
      system:
        'You are an inventory agent for a Claude Code setup. ' +
        'Your only job is to list files and their metadata. ' +
        'Do not comment on quality — that is a later pass. ' +
        'Output JSON exactly matching the requested schema.',
      user:
        `Below is a Claude Code setup (.claude/ directory contents).\n\n${filesText}\n\n` +
        `Return a JSON summary: {\n  "total_files": number,\n  "total_bytes": number,\n  "has_claude_md": bool,\n  "has_settings": bool,\n  "files": [{ "path": string, "type": "rule|command|hook|settings|memory|claude_md|other", "bytes": number, "lines": number, "has_frontmatter"?: bool, "executable"?: bool }]\n}`,
      schema: InventorySchema,
      cacheable: false,
      maxOutputTokens: 4096,
      temperature: 0.0,
    },
    { brandId: ctx.brandId, reviewId: ctx.reviewId, supabase: ctx.supabase },
  );

  // -------- Pass 2: Rubric Check (Sonnet with cached rubric) --------
  const { rubric } = loadRubric();
  const rubricSystem = rubricToSystemPrompt(rubric);

  const rubricResult = await llm.complete<{ findings: RubricFinding[] }>(
    {
      task: 'rubric_check',
      system: rubricSystem,
      user:
        'Here is the setup to review. Emit a finding for every check that FAILS. ' +
        'Skip checks that PASS. For each finding, the evidence.snippet MUST be copy-pasted verbatim from the input below.\n\n' +
        filesText +
        '\n\nRespond with JSON: { "findings": [{ check_id, severity, title, reasoning, evidence: { file_path, line_start?, line_end?, snippet? }, fix_summary, confidence }] }',
      schema: RubricPassResultSchema,
      cacheable: true,
      maxOutputTokens: 8192,
      temperature: 0.1,
    },
    { brandId: ctx.brandId, reviewId: ctx.reviewId, supabase: ctx.supabase },
  );

  // -------- Validate evidence (deterministic, not LLM) --------
  const validated = validateEvidence(rubricResult.output.findings, { files: input.files });
  const kept = validated.filter((f) => f.is_validated);
  const dropped = validated.filter((f) => !f.is_validated);

  // Final confidence filter (threshold from thresholds.yaml; hardcoded here, reload later)
  const surfaceable = kept.filter((f) => f.confidence >= 0.6);

  // -------- Pass 3: Ranking + top-3 + score + code-diff (Opus) --------
  const rankingResult = await llm.complete<RankingResult>(
    {
      task: 'ranking',
      system:
        'You are the final-pass reviewer for Rulepack. You rank findings, assign a 0-100 setup score, and write the exact fix code-diff for the top 3. ' +
        'Scoring rubric: 100 = zero findings; subtract 12 per critical, 6 per high, 3 per medium, 1 per low. Floor at 10. ' +
        'Select top 3 by severity × confidence × actionability. ' +
        'For top 3 only, write a unified-diff `fix_code_diff` that shows the minimal change to fix the issue.',
      user:
        `Findings (already validated):\n${JSON.stringify(surfaceable, null, 2)}\n\n` +
        `Return JSON: { score, summary, findings: [{ rank, is_top3, check_id, severity, title, reasoning, evidence, fix_summary, confidence, fix_code_diff? }] }. ` +
        `Cap total findings at 12. Include fix_code_diff ONLY for the top 3.`,
      schema: RankingResultSchema,
      cacheable: false,
      maxOutputTokens: 8192,
      temperature: 0.1,
    },
    { brandId: ctx.brandId, reviewId: ctx.reviewId, supabase: ctx.supabase },
  );

  const totalCost =
    inventoryResult.cost_usd + rubricResult.cost_usd + rankingResult.cost_usd;

  return {
    inventory: inventoryResult.output,
    findings: kept,
    validation_dropped: dropped,
    ranked: rankingResult.output,
    score: rankingResult.output.score,
    total_cost_usd: totalCost,
  };
}

function serializeFiles(files: Map<string, string>): string {
  const parts: string[] = [];
  // Sort paths for deterministic input ordering (helps prompt caching).
  const sorted = [...files.keys()].sort();
  for (const path of sorted) {
    const content = files.get(path) ?? '';
    parts.push(`### ${path}\n\`\`\`\n${content}\n\`\`\``);
  }
  return parts.join('\n\n');
}
