import { z } from 'zod';
import type {
  ContentGenerator,
  ContentSeed,
  GeneratorContext,
  GeneratorResult,
} from './types.js';
import { pickTemplate } from './types.js';
import { TrackedLLM } from '../llm/tracked.js';

const MAX_TWEET_CHARS = 270;

const ThreadSchema = z.object({
  tweets: z
    .array(
      z.object({
        role: z.enum(['hook', 'finding', 'pattern', 'cta']),
        text: z.string().min(10).max(MAX_TWEET_CHARS),
      }),
    )
    .min(4)
    .max(8),
});

type ThreadPayload = z.infer<typeof ThreadSchema>;

const TEMPLATE_IDS = ['findings-breakdown', 'pattern-first'] as const;

export class TwitterThreadGenerator implements ContentGenerator<ThreadPayload> {
  readonly name = 'twitter-thread';
  readonly format = 'twitter_thread';

  async generate(
    seed: ContentSeed,
    ctx: GeneratorContext,
  ): Promise<GeneratorResult<ThreadPayload>> {
    const llm = ctx.llm ?? new TrackedLLM();
    const template = pickTemplate(TEMPLATE_IDS, seed.seed_id);

    const system = `You are the Rulepack brand account writing an X/Twitter thread.

Voice: technical, opinionated, low-key. Never clickbait. No hashtag spam (max 1 hashtag total,
and only #claudecode). The brand has no face — no "I"/"we had" personal stories. Write from the
tool's perspective.

You will receive a review summary with an anonymized setup score and top findings. Your job:

1. Pick the ${template === 'pattern-first' ? 'pattern-first' : 'findings-breakdown'} structure.
2. Write ${template === 'pattern-first' ? '5-7' : '5-8'} tweets, each ≤${MAX_TWEET_CHARS} chars.
3. Start with a hook tweet that states the interesting fact (score + count, or pattern).
4. Middle tweets cover findings (in findings-breakdown) or pattern details (in pattern-first).
5. End with a single CTA tweet pointing to rulepack.io.

Rules of thumb:
- Be concrete. Use file:line where helpful.
- No filler. Every line earns its space.
- Code examples are fine inside triple backticks if a finding really needs one — but keep them < 100 chars.

Output: JSON matching the schema. Nothing else.`;

    const user = `Setup score: ${seed.score}/100
Findings (anonymized):
${seed.anonymized_findings
  .slice(0, 5)
  .map(
    (f, i) =>
      `${i + 1}. [${f.severity}] ${f.title}\n   file: ${f.safe_evidence_file ?? '(metadata)'}\n   fix: ${f.fix_summary}`,
  )
  .join('\n')}

Respond with JSON:
{ "tweets": [{ "role": "hook|finding|pattern|cta", "text": "..." }] }
wrapped in <output>…</output>.`;

    const result = await llm.complete<ThreadPayload>(
      {
        task: 'content_thread',
        system,
        user,
        schema: ThreadSchema,
        cacheable: true,
        maxOutputTokens: 2048,
        temperature: 0.4,
      },
      { brandId: ctx.brandId, supabase: ctx.supabase },
    );

    // Confidence: each tweet under length limit + hook + cta present.
    const hasHook = result.output.tweets.some((t) => t.role === 'hook');
    const hasCta = result.output.tweets.some((t) => t.role === 'cta');
    const underLimit = result.output.tweets.every((t) => t.text.length <= MAX_TWEET_CHARS);
    const confidence = hasHook && hasCta && underLimit ? 0.85 : 0.55;

    return {
      payload: result.output,
      template_id: template,
      confidence_score: confidence,
      generator_cost_cents: Math.ceil(result.cost_usd * 100),
    };
  }
}
