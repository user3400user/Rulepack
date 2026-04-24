/**
 * LLM provider abstraction.
 *
 * Every Claude/OpenAI call in the pipeline must go through this interface.
 * Rationale: the Anti-Anthropic-Hedge (Mod 4). If Anthropic breaks terms,
 * raises prices, or is superseded, we swap implementations without rewriting
 * the pipeline.
 */

import { z } from 'zod';

export type LLMTask =
  | 'inventory'
  | 'rubric_check'
  | 'ranking'
  | 'anonymization'
  | 'content_script'
  | 'content_thread'
  | 'content_blog'
  | 'content_linkedin'
  | 'content_reddit_draft'
  | 'content_newsletter'
  | 'judge';

export type LLMModelTier = 'haiku' | 'sonnet' | 'opus' | 'gpt-mini' | 'gpt-full';

export interface LLMCompletionRequest {
  task: LLMTask;
  system: string;
  user: string;
  /** If provided, system prompt is cached (Anthropic prompt caching). */
  cacheable?: boolean;
  /** Force a specific tier; default picks by task. */
  tier?: LLMModelTier;
  /** Expected structured output schema; enforced via zod. */
  schema?: z.ZodSchema<unknown>;
  maxOutputTokens?: number;
  temperature?: number;
  /** For cost accounting and debugging. */
  traceId?: string;
}

export interface LLMCompletionResult<T = unknown> {
  output: T;
  rawText: string;
  model: string;
  usage: {
    input_tokens: number;
    output_tokens: number;
    cache_read_tokens?: number;
    cache_write_tokens?: number;
  };
  cost_usd: number;
  duration_ms: number;
}

export interface LLMProvider {
  name: string;
  complete<T = unknown>(req: LLMCompletionRequest): Promise<LLMCompletionResult<T>>;
}

/** Default task → tier routing. Override per-call via `req.tier`. */
export function selectTier(task: LLMTask): LLMModelTier {
  switch (task) {
    case 'inventory':
    case 'anonymization':
      return 'haiku';
    case 'rubric_check':
    case 'content_script':
    case 'content_thread':
    case 'content_blog':
    case 'content_linkedin':
    case 'content_reddit_draft':
    case 'content_newsletter':
    case 'judge':
      return 'sonnet';
    case 'ranking':
      return 'opus';
  }
}

/** Anthropic / OpenAI pricing per million tokens (public list, USD). */
export const MODEL_PRICING_USD_PER_M_TOKENS: Record<LLMModelTier, { input: number; output: number; cache_read: number; cache_write: number }> = {
  haiku: { input: 1, output: 5, cache_read: 0.1, cache_write: 1.25 },
  sonnet: { input: 3, output: 15, cache_read: 0.3, cache_write: 3.75 },
  opus: { input: 15, output: 75, cache_read: 1.5, cache_write: 18.75 },
  'gpt-mini': { input: 0.15, output: 0.6, cache_read: 0.075, cache_write: 0.15 },
  'gpt-full': { input: 2.5, output: 10, cache_read: 1.25, cache_write: 2.5 },
};

export function estimateCost(
  tier: LLMModelTier,
  usage: LLMCompletionResult['usage'],
): number {
  const p = MODEL_PRICING_USD_PER_M_TOKENS[tier];
  const perToken = (usd: number) => usd / 1_000_000;

  const input = (usage.input_tokens ?? 0) * perToken(p.input);
  const output = (usage.output_tokens ?? 0) * perToken(p.output);
  const cacheRead = (usage.cache_read_tokens ?? 0) * perToken(p.cache_read);
  const cacheWrite = (usage.cache_write_tokens ?? 0) * perToken(p.cache_write);

  return Number((input + output + cacheRead + cacheWrite).toFixed(6));
}

/** Hard daily cap — checked before every call. Reads from env. */
export const DAILY_CAP_USD = Number(process.env.ANTHROPIC_DAILY_CAP_USD ?? 100);
