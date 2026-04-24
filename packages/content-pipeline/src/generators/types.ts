import { z } from 'zod';
import type { Uuid } from '@rulepack/db';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@rulepack/db';
import type { TrackedLLM } from '../llm/tracked.js';

export const StoryBeatSchema = z.object({
  type: z.enum(['hook', 'problem', 'solution', 'cta', 'score_reveal']),
  text: z.string().max(500),
  timing_seconds: z.number().optional(),
});

export const AnonymizedFindingSchema = z.object({
  finding_id: z.string().uuid(),
  check_id: z.string(),
  severity: z.enum(['critical', 'high', 'medium', 'low', 'info']),
  title: z.string(),
  safe_evidence_file: z.string().nullable(),
  safe_snippet: z.string().nullable(),
  fix_summary: z.string(),
});

export const ContentSeedSchema = z.object({
  seed_id: z.string().uuid(),
  review_id: z.string().uuid(),
  score: z.number().int().min(0).max(100),
  hook_candidates: z.array(z.string()).min(1),
  story_beats: z.array(StoryBeatSchema),
  anonymized_findings: z.array(AnonymizedFindingSchema),
  stack_tag: z.string().optional(),
});

export type StoryBeat = z.infer<typeof StoryBeatSchema>;
export type AnonymizedFinding = z.infer<typeof AnonymizedFindingSchema>;
export type ContentSeed = z.infer<typeof ContentSeedSchema>;

export interface GeneratorContext {
  brandId: Uuid;
  supabase: SupabaseClient<Database>;
  llm?: TrackedLLM;
  siteUrl: string;
}

export interface GeneratorResult<TPayload = unknown> {
  asset_id?: Uuid;
  payload: TPayload;
  template_id: string;
  confidence_score: number;
  generator_cost_cents: number;
}

export interface ContentGenerator<TPayload = unknown> {
  readonly name: string;
  readonly format: string;
  generate(seed: ContentSeed, ctx: GeneratorContext): Promise<GeneratorResult<TPayload>>;
}

/** Utility: pick one template-id at random from a template-ensemble. */
export function pickTemplate(ids: readonly string[], seedId: string): string {
  // Deterministic per-seed: avoids random different templates on retries.
  let hash = 0;
  for (const ch of seedId) hash = (hash * 31 + ch.charCodeAt(0)) & 0xffffffff;
  return ids[Math.abs(hash) % ids.length] ?? ids[0]!;
}
