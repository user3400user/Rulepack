import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

const __dirname = dirname(fileURLToPath(import.meta.url));

const GateSchema = z.object({
  deadline: z.string(),
  pass_policy: z.enum(['any_of', 'all_of']),
}).passthrough();

const ThresholdsSchema = z.object({
  version: z.string(),
  confidence: z.object({
    auto_publish_min: z.number().min(0).max(1),
    manual_review_min: z.number().min(0).max(1),
    discard_threshold: z.number().min(0).max(1),
    force_manual_first_n: z.number().int().nonnegative(),
    force_manual_until_date: z.string(),
    weights: z.record(z.string(), z.number()),
  }),
  findings: z.object({
    min_confidence_to_surface: z.number(),
    max_total_findings: z.number().int().positive(),
    min_total_findings: z.number().int().nonnegative(),
  }).passthrough(),
  rate_limits: z.record(z.string(), z.record(z.string(), z.number())).or(z.any()),
  cost_caps: z.record(z.string(), z.record(z.string(), z.number())).or(z.any()),
  pipeline_health: z.any(),
  retention: z.record(z.string(), z.number().int().nonnegative()),
  gates: z.record(z.string(), GateSchema),
  meta_angle: z.object({
    enabled_until_paying_customers: z.number().int().nonnegative(),
    meta_content_ratio: z.number().min(0).max(1),
    auto_flip_on_trigger: z.boolean(),
  }),
});

export type Thresholds = z.infer<typeof ThresholdsSchema>;

let cached: Thresholds | null = null;

export function loadThresholds(path?: string): Thresholds {
  if (cached && !path) return cached;
  const resolved = path ?? resolve(__dirname, '../../config/thresholds.yaml');
  const raw = readFileSync(resolved, 'utf-8');
  const parsed = ThresholdsSchema.parse(parseYaml(raw));
  if (!path) cached = parsed;
  return parsed;
}
