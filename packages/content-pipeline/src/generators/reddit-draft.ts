import { z } from 'zod';
import type {
  ContentGenerator,
  ContentSeed,
  GeneratorContext,
  GeneratorResult,
} from './types.js';
import { TrackedLLM } from '../llm/tracked.js';

const RedditSchema = z.object({
  title: z.string().min(20).max(300),
  body: z.string().min(300).max(8000),
  first_comment: z.string().min(40).max(500),
  target_subreddit: z.enum(['ClaudeAI', 'LocalLLaMA', 'SideProject', 'ChatGPTCoding']),
});

type RedditDraftPayload = z.infer<typeof RedditSchema>;

export class RedditDraftGenerator implements ContentGenerator<RedditDraftPayload> {
  readonly name = 'reddit-draft';
  readonly format = 'reddit_draft';

  async generate(
    seed: ContentSeed,
    ctx: GeneratorContext,
  ): Promise<GeneratorResult<RedditDraftPayload>> {
    const llm = ctx.llm ?? new TrackedLLM();

    const system = `You draft a Reddit post for r/ClaudeAI (or r/ChatGPTCoding if more fitting).

Critical constraints:
- DRAFT ONLY. This output is NEVER auto-posted. A human reviews and posts manually.
- NO links in the body. Body is pure value — post the link in the first comment.
- Title must NOT include "Rulepack" or any brand name. Title sells the *content*, not the brand.
- Tone: helpful engineer sharing findings. Not promotional. Not salesy.
- Body 300-1500 words. Include numbered findings with before/after if helpful.
- Body must include TL;DR in the first line.

Output: JSON with title, body, first_comment, target_subreddit.`;

    const user = `Score: ${seed.score}/100
Findings:
${seed.anonymized_findings.slice(0, 5).map((f, i) => `${i + 1}. [${f.severity}] ${f.title}`).join('\n')}

Pick the best sub (default r/ClaudeAI). Output JSON wrapped in <output>…</output>.`;

    const result = await llm.complete<RedditDraftPayload>(
      {
        task: 'content_reddit_draft',
        system,
        user,
        schema: RedditSchema,
        cacheable: true,
        maxOutputTokens: 4096,
        temperature: 0.5,
      },
      { brandId: ctx.brandId, supabase: ctx.supabase },
    );

    return {
      payload: result.output,
      template_id: 'show-and-tell',
      confidence_score: 0.6, // always manual review
      generator_cost_cents: Math.ceil(result.cost_usd * 100),
    };
  }
}
