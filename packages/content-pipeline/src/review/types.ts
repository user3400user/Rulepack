import { z } from 'zod';

export const InventoryFileSchema = z.object({
  path: z.string(),
  type: z.enum(['rule', 'command', 'hook', 'settings', 'memory', 'claude_md', 'other']),
  bytes: z.number().int().nonnegative(),
  lines: z.number().int().nonnegative(),
  has_frontmatter: z.boolean().optional(),
  executable: z.boolean().optional(),
});

export const InventorySchema = z.object({
  total_files: z.number().int().nonnegative(),
  total_bytes: z.number().int().nonnegative(),
  has_claude_md: z.boolean(),
  has_settings: z.boolean(),
  files: z.array(InventoryFileSchema),
});

export type Inventory = z.infer<typeof InventorySchema>;

export const EvidenceSchema = z.object({
  file_path: z.string(),
  line_start: z.number().int().nonnegative().optional(),
  line_end: z.number().int().nonnegative().optional(),
  snippet: z.string().max(2000).optional(),
});

export const RubricFindingSchema = z.object({
  check_id: z.string().regex(/^[A-Z]{3}-\d{2}$/),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  title: z.string().min(10).max(200),
  reasoning: z.string().min(10).max(2000),
  evidence: EvidenceSchema,
  fix_summary: z.string().min(10).max(500),
  confidence: z.number().min(0).max(1),
});

export const RubricPassResultSchema = z.object({
  findings: z.array(RubricFindingSchema),
});

export type RubricFinding = z.infer<typeof RubricFindingSchema>;

export const RankedFindingSchema = RubricFindingSchema.extend({
  rank: z.number().int().positive(),
  is_top3: z.boolean(),
  fix_code_diff: z.string().optional(),
});

export const RankingResultSchema = z.object({
  score: z.number().int().min(0).max(100),
  findings: z.array(RankedFindingSchema),
  summary: z.string().max(500),
});

export type RankedFinding = z.infer<typeof RankedFindingSchema>;
export type RankingResult = z.infer<typeof RankingResultSchema>;
