import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Uuid } from '@rulepack/db';
import { regexGate } from './regex-gate.js';
import { llmJudge } from './llm-gate.js';
import type { TrackedLLM } from '../llm/tracked.js';

export interface AnonymizationInput {
  finding_id: Uuid;
  check_id: string;
  severity: string;
  title: string;
  evidence_file?: string | null;
  evidence_snippet?: string | null;
}

export interface AnonymizationOutput {
  finding_id: Uuid;
  passed: boolean;
  reason: string;
  safe_evidence_file?: string | null;
  safe_snippet?: string | null;
  gate_reached: 'regex' | 'llm';
}

/**
 * Double-gate anonymization. Runs regex first (cheap, instant). If regex flags → reject.
 * Otherwise LLM judge reviews → pass / scrub / reject.
 *
 * Only findings that make it through BOTH gates become content seed material.
 * Others live on in the review (user sees them) but never leave Rulepack's database.
 */
export async function anonymize(
  input: AnonymizationInput,
  ctx: {
    brandId: Uuid;
    reviewId: Uuid;
    supabase: SupabaseClient<Database>;
    llm?: TrackedLLM;
  },
): Promise<AnonymizationOutput> {
  const gate1 = regexGate({
    evidenceFile: input.evidence_file,
    snippet: input.evidence_snippet,
  });

  if (!gate1.passed) {
    return {
      finding_id: input.finding_id,
      passed: false,
      reason: `regex_gate:${gate1.reasons.join(',')}`,
      gate_reached: 'regex',
    };
  }

  // If regex did minor scrubbing, use the scrubbed values as LLM input.
  const snippet = gate1.scrubbed?.snippet ?? input.evidence_snippet ?? null;
  const evidenceFile = gate1.scrubbed?.evidence_file ?? input.evidence_file ?? null;

  const verdict = await llmJudge(
    {
      check_id: input.check_id,
      severity: input.severity,
      title: input.title,
      snippet,
      evidence_file: evidenceFile,
    },
    ctx,
  );

  if (verdict.verdict === 'reject') {
    return {
      finding_id: input.finding_id,
      passed: false,
      reason: `llm_gate:${verdict.reason}`,
      gate_reached: 'llm',
    };
  }

  if (verdict.verdict === 'scrub') {
    return {
      finding_id: input.finding_id,
      passed: true,
      reason: 'llm_scrub',
      safe_snippet: verdict.scrubbed_snippet ?? snippet,
      safe_evidence_file: evidenceFile,
      gate_reached: 'llm',
    };
  }

  return {
    finding_id: input.finding_id,
    passed: true,
    reason: 'llm_pass',
    safe_snippet: snippet,
    safe_evidence_file: evidenceFile,
    gate_reached: 'llm',
  };
}
