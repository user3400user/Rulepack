import { z } from 'zod';
import type {
  ContentGenerator,
  ContentSeed,
  GeneratorContext,
  GeneratorResult,
} from './types.js';
import { TrackedLLM } from '../llm/tracked.js';

const LinkedInSchema = z.object({
  body: z.string().min(300).max(3000),
  hashtags: z.array(z.string().regex(/^#\w+$/)).max(3),
});

type LinkedInPayload = z.infer<typeof LinkedInSchema>;

export class LinkedInPostGenerator implements ContentGenerator<LinkedInPayload> {
  readonly name = 'linkedin-post';
  readonly format = 'linkedin_post';

  async generate(
    seed: ContentSeed,
    ctx: GeneratorContext,
  ): Promise<GeneratorResult<LinkedInPayload>> {
    const llm = ctx.llm ?? new TrackedLLM();

    const system = `You write a LinkedIn Company-Page post for Rulepack. Faceless brand voice.

- 300-900 words.
- Structure: hook (first 120 chars), context, 3 findings, pattern, CTA.
- No engagement bait. No "thoughts?". No "what do YOU think?".
- At most 3 hashtags at the bottom.
- First-person plural ("we") is acceptable as brand voice. Never refer to a specific person.
- Plain text — LinkedIn strips markdown.

Output: JSON matching the schema.`;

    const user = `Setup score: ${seed.score}/100
Top findings:
${seed.anonymized_findings
  .slice(0, 3)
  .map((f, i) => `${i + 1}. ${f.title} (${f.severity})`)
  .join('\n')}

Pattern candidate: ${seed.hook_candidates[0] ?? ''}

Output JSON wrapped in <output>…</output>.`;

    const result = await llm.complete<LinkedInPayload>(
      {
        task: 'content_linkedin',
        system,
        user,
        schema: LinkedInSchema,
        cacheable: true,
        maxOutputTokens: 2048,
        temperature: 0.5,
      },
      { brandId: ctx.brandId, supabase: ctx.supabase },
    );

    return {
      payload: result.output,
      template_id: 'case-study',
      confidence_score: 0.75,
      generator_cost_cents: Math.ceil(result.cost_usd * 100),
    };
  }
}
