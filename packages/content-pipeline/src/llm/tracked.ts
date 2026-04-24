import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Uuid } from '@rulepack/db';
import { ClaudeProvider } from './claude.js';
import { OpenAIProvider } from './openai.js';
import {
  DAILY_CAP_USD,
  type LLMCompletionRequest,
  type LLMCompletionResult,
  type LLMProvider,
} from './provider.js';

/**
 * Wraps any provider with:
 * - Pre-call cost guard (daily cap).
 * - Post-call cost logging to `review_artifacts`.
 * - Automatic OpenAI fallback on Claude-500/overloaded.
 */

export class TrackedLLM {
  private primary: LLMProvider;
  private fallback: LLMProvider;

  constructor(primary: LLMProvider = new ClaudeProvider(), fallback: LLMProvider = new OpenAIProvider()) {
    this.primary = primary;
    this.fallback = fallback;
  }

  async complete<T = unknown>(
    req: LLMCompletionRequest,
    ctx: { brandId: Uuid; reviewId?: Uuid; supabase?: SupabaseClient<Database> },
  ): Promise<LLMCompletionResult<T>> {
    if (ctx.supabase) {
      await this.enforceDailyCap(ctx.supabase, ctx.brandId);
    }

    let result: LLMCompletionResult<T>;
    let providerName = this.primary.name;

    try {
      result = await this.primary.complete<T>(req);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const isRetryable = /overloaded|5\d\d|timeout|ETIMEDOUT/i.test(message);
      if (!isRetryable) throw err;

      providerName = this.fallback.name;
      result = await this.fallback.complete<T>(req);
    }

    if (ctx.supabase && ctx.reviewId) {
      await this.logArtifact(ctx.supabase, ctx.brandId, ctx.reviewId, providerName, req, result);
    }

    return result;
  }

  private async enforceDailyCap(supabase: SupabaseClient<Database>, brandId: Uuid): Promise<void> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data } = await supabase
      .from('review_artifacts')
      .select('cost_usd')
      .eq('brand_id', brandId)
      .gt('created_at', since);

    const spent = (data ?? []).reduce((sum, row) => sum + Number(row.cost_usd ?? 0), 0);
    if (spent >= DAILY_CAP_USD) {
      throw new DailyCapExceededError(spent, DAILY_CAP_USD);
    }
  }

  private async logArtifact(
    supabase: SupabaseClient<Database>,
    brandId: Uuid,
    reviewId: Uuid,
    providerName: string,
    req: LLMCompletionRequest,
    result: LLMCompletionResult,
  ): Promise<void> {
    await supabase.from('review_artifacts').insert({
      brand_id: brandId,
      review_id: reviewId,
      kind: req.task,
      payload: {
        system_preview: req.system.slice(0, 200),
        user_preview: req.user.slice(0, 500),
        output_preview:
          typeof result.output === 'string'
            ? result.output.slice(0, 500)
            : JSON.stringify(result.output).slice(0, 500),
        provider: providerName,
      },
      llm_model: result.model,
      input_tokens: result.usage.input_tokens,
      output_tokens: result.usage.output_tokens,
      cost_usd: result.cost_usd,
      duration_ms: result.duration_ms,
    });
  }
}

export class DailyCapExceededError extends Error {
  constructor(public readonly spent: number, public readonly cap: number) {
    super(`Daily LLM cost cap exceeded: $${spent.toFixed(2)} >= $${cap}`);
    this.name = 'DailyCapExceededError';
  }
}
