import Anthropic from '@anthropic-ai/sdk';
import type { z } from 'zod';
import {
  type LLMCompletionRequest,
  type LLMCompletionResult,
  type LLMModelTier,
  type LLMProvider,
  estimateCost,
  selectTier,
} from './provider.js';

/**
 * Anthropic Claude provider.
 *
 * - Prompt-caching via `cache_control: ephemeral` on the system prompt when
 *   `req.cacheable = true`. 90% token savings on the review rubric and content
 *   templates, which are stable across thousands of calls.
 * - Structured outputs via zod schema: we request `<output>…</output>` tags
 *   with JSON inside, then parse-and-validate. Anthropic tool-use would also
 *   work but wraps us in their schema; this approach is provider-agnostic.
 */

const MODEL_BY_TIER: Record<LLMModelTier, string> = {
  haiku: 'claude-haiku-4-5-20251001',
  sonnet: 'claude-sonnet-4-6',
  opus: 'claude-opus-4-7',
  'gpt-mini': 'claude-haiku-4-5-20251001', // fallback if OpenAI not configured
  'gpt-full': 'claude-sonnet-4-6',
};

export class ClaudeProvider implements LLMProvider {
  readonly name = 'claude';
  private client: Anthropic;

  constructor(apiKey?: string) {
    this.client = new Anthropic({ apiKey: apiKey ?? process.env.ANTHROPIC_API_KEY });
  }

  async complete<T = unknown>(req: LLMCompletionRequest): Promise<LLMCompletionResult<T>> {
    const tier = req.tier ?? selectTier(req.task);
    const model = MODEL_BY_TIER[tier];
    const started = Date.now();

    const systemBlocks: Anthropic.Messages.TextBlockParam[] = [
      {
        type: 'text',
        text: req.system,
        ...(req.cacheable ? { cache_control: { type: 'ephemeral' } } : {}),
      },
    ];

    const userContent = req.schema
      ? `${req.user}\n\nRespond with a single JSON object wrapped in <output>…</output> tags. It must match the expected shape exactly — no prose outside the tags.`
      : req.user;

    const response = await this.client.messages.create({
      model,
      max_tokens: req.maxOutputTokens ?? 4096,
      temperature: req.temperature ?? 0.2,
      system: systemBlocks,
      messages: [{ role: 'user', content: userContent }],
    });

    const rawText = response.content
      .filter((c): c is Anthropic.Messages.TextBlock => c.type === 'text')
      .map((c) => c.text)
      .join('\n')
      .trim();

    const parsed = req.schema ? parseWithSchema(rawText, req.schema) : (rawText as T);

    const usage = {
      input_tokens: response.usage.input_tokens,
      output_tokens: response.usage.output_tokens,
      cache_read_tokens: response.usage.cache_read_input_tokens ?? 0,
      cache_write_tokens: response.usage.cache_creation_input_tokens ?? 0,
    };

    return {
      output: parsed as T,
      rawText,
      model,
      usage,
      cost_usd: estimateCost(tier, usage),
      duration_ms: Date.now() - started,
    };
  }
}

function parseWithSchema<T>(rawText: string, schema: z.ZodSchema<T>): T {
  const match = rawText.match(/<output>([\s\S]*?)<\/output>/);
  const jsonText = match?.[1]?.trim() ?? rawText;

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (error) {
    throw new Error(`Claude response was not valid JSON: ${error instanceof Error ? error.message : error}\n\nRaw: ${rawText.slice(0, 500)}`);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new Error(
      `Claude response failed schema validation: ${result.error.message}\n\nParsed: ${JSON.stringify(parsed).slice(0, 500)}`,
    );
  }

  return result.data;
}
