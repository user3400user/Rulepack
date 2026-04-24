import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

const __dirname = dirname(fileURLToPath(import.meta.url));

const RubricCheckSchema = z.object({
  id: z.string().regex(/^[A-Z]{3}-\d{2}$/),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  title: z.string().min(10),
  description: z.string().min(10),
  detection: z.enum(['static', 'llm', 'hybrid']),
  evidence: z.object({
    required: z.array(z.enum(['file_path', 'line_start', 'line_end', 'snippet'])),
    rule: z.string(),
  }),
  fix_summary: z.string(),
  references: z.array(z.string().url()).optional(),
});

const RubricFileSchema = z.object({
  version: z.string(),
  updated_at: z.string(),
  source_of_truth: z.string().optional(),
  security: z.array(RubricCheckSchema),
  memory: z.array(RubricCheckSchema),
  rules: z.array(RubricCheckSchema),
  commands: z.array(RubricCheckSchema),
  hooks: z.array(RubricCheckSchema),
  mcp: z.array(RubricCheckSchema),
  settings: z.array(RubricCheckSchema),
  anti_patterns: z.array(RubricCheckSchema),
});

export type RubricCheck = z.infer<typeof RubricCheckSchema>;
export type RubricFile = z.infer<typeof RubricFileSchema>;

const CATEGORY_KEYS = [
  'security',
  'memory',
  'rules',
  'commands',
  'hooks',
  'mcp',
  'settings',
  'anti_patterns',
] as const;

export type RubricCategory = (typeof CATEGORY_KEYS)[number];

let cached: { rubric: RubricFile; checks: RubricCheck[] } | null = null;

/** Load, parse, validate, and cache the rubric YAML. */
export function loadRubric(path?: string): { rubric: RubricFile; checks: RubricCheck[] } {
  if (cached && !path) return cached;

  const resolvedPath =
    path ?? resolve(__dirname, '../../../config/rubric.yaml');

  const raw = readFileSync(resolvedPath, 'utf-8');
  const parsed = parseYaml(raw);
  const rubric = RubricFileSchema.parse(parsed);

  const checks: RubricCheck[] = [];
  for (const cat of CATEGORY_KEYS) {
    for (const check of rubric[cat]) {
      checks.push(check);
    }
  }

  const result = { rubric, checks };
  if (!path) cached = result;
  return result;
}

/** Turn the rubric into a compact system-prompt string suitable for cache_control. */
export function rubricToSystemPrompt(rubric: RubricFile): string {
  const lines: string[] = [
    'You are the Rulepack review engine.',
    'Your job is to evaluate a Claude Code setup against the rubric below.',
    'Output findings for EVERY check that FAILS. Do NOT list passing checks.',
    '',
    `Rubric version: ${rubric.version} (updated ${rubric.updated_at})`,
    '',
    '# Rubric',
    '',
  ];

  for (const cat of CATEGORY_KEYS) {
    lines.push(`## ${cat.toUpperCase()}`);
    for (const c of rubric[cat]) {
      lines.push('');
      lines.push(`### ${c.id} — ${c.title}`);
      lines.push(`Severity: ${c.severity} · Detection: ${c.detection}`);
      lines.push(`Description: ${c.description}`);
      lines.push(`Rule: ${c.evidence.rule}`);
      lines.push(`Evidence required: ${c.evidence.required.join(', ')}`);
      lines.push(`Fix summary: ${c.fix_summary}`);
    }
    lines.push('');
  }

  lines.push('# Output contract');
  lines.push('Respond with a single JSON object matching the schema you will receive.');
  lines.push('EVERY finding must include evidence with exact file_path and a snippet pulled verbatim from the input.');
  lines.push('Do not invent or paraphrase code — if you cannot pull a verbatim snippet, do not emit the finding.');

  return lines.join('\n');
}

export function getCheckById(checkId: string): RubricCheck | undefined {
  const { checks } = loadRubric();
  return checks.find((c) => c.id === checkId);
}
