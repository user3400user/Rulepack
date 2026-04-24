import OpenAI from 'openai';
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
 * OpenAI fallback provider. Used when Claude is down, or when a specific call
 * wants a different provider (e.g. cost optimization on low-stakes tasks).
 */

const MODEL_BY_TIER: Record<LLMModelTier, string> = {
  haiku: 'gpt-4o-mini',
  sonnet: 'gpt-4o',
  opus: 'gpt-4o',
  'gpt-mini': 'gpt-4o-mini',
  'gpt-full': 'gpt-4o',
};

export class OpenAIProvider implements LLMProvider {
  readonly name = 'openai';
  private client: OpenAI;

  constructor(apiKey?: string) {
    this.client = new OpenAI({ apiKey: apiKey ?? process.env.OPENAI_API_KEY });
  }

  async complete<T = unknown>(req: LLMCompletionRequest): Promise<LLMCompletionResult<T>> {
    const tier = req.tier ?? selectTier(req.task);
    const model = MODEL_BY_TIER[tier];
    const started = Date.now();

    const response = await this.client.chat.completions.create({
      model,
      max_completion_tokens: req.maxOutputTokens ?? 4096,
      temperature: req.temperature ?? 0.2,
      messages: [
        { role: 'system', content: req.system },
        {
          role: 'user',
          content: req.schema
            ? `${req.user}\n\nRespond with a single JSON object wrapped in <output>…</output> tags.`
            : req.user,
        },
      ],
      ...(req.schema ? { response_format: { type: 'json_object' as const } } : {}),
    });

    const rawText = response.choices[0]?.message?.content?.trim() ?? '';
    const parsed = req.schema ? parseWithSchema(rawText, req.schema) : (rawText as T);

    const usage = {
      input_tokens: response.usage?.prompt_tokens ?? 0,
      output_tokens: response.usage?.completion_tokens ?? 0,
      cache_read_tokens: 0,
      cache_write_tokens: 0,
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
    throw new Error(`OpenAI response was not valid JSON: ${error instanceof Error ? error.message : error}\n\nRaw: ${rawText.slice(0, 500)}`);
  }

  const result = schema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`OpenAI response failed schema validation: ${result.error.message}`);
  }

  return result.data;
}
