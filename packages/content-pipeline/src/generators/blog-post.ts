import { z } from 'zod';
import type {
  ContentGenerator,
  ContentSeed,
  GeneratorContext,
  GeneratorResult,
} from './types.js';
import { pickTemplate } from './types.js';
import { TrackedLLM } from '../llm/tracked.js';

const BlogSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{6,80}$/),
  title: z.string().min(10).max(120),
  description: z.string().min(40).max(180),
  mdx: z.string().min(800).max(10_000),
  tags: z.array(z.string()).min(1).max(5),
  related_solutions: z.array(z.string()).max(5),
});

type BlogPayload = z.infer<typeof BlogSchema>;

const TEMPLATE_IDS = ['fix-tutorial', 'case-study'] as const;

export class BlogPostGenerator implements ContentGenerator<BlogPayload> {
  readonly name = 'blog-post';
  readonly format = 'blog_post';

  async generate(
    seed: ContentSeed,
    ctx: GeneratorContext,
  ): Promise<GeneratorResult<BlogPayload>> {
    const llm = ctx.llm ?? new TrackedLLM();
    const template = pickTemplate(TEMPLATE_IDS, seed.seed_id);

    const system = `You are the Rulepack technical blog — faceless, precise, useful.

Structure (pick ONE based on the template):
- "fix-tutorial": walk the reader through detecting, understanding, and fixing a single
  high-severity finding. 3-5 H2 sections. 2+ fenced code blocks. Ends with "Related solutions"
  linking to ids from the library.
- "case-study": anonymized write-up of the whole review. Setup score, three standout findings,
  pattern across them, CTA to run your own review. No identifying details.

Constraints:
- MDX output (standard Markdown + frontmatter). Include YAML frontmatter at top with
  title, description, date (today), author: "Rulepack", tags.
- 800-2000 words.
- Internal links to /dashboard/library/<solution-id> where relevant.
- NO links to external sites except rulepack.io.
- NO "we did X" personal tone. No mention of a founder or team.
- NEVER include identifying info: no repo names, no company names, no file paths starting
  with /Users/<name>.

Output: JSON matching the schema. The mdx field contains the whole post body (with frontmatter).`;

    const user = `Template: ${template}
Setup score: ${seed.score}/100
Stack tag: ${seed.stack_tag ?? 'agnostic'}
Findings to use (anonymized):
${seed.anonymized_findings
  .slice(0, 5)
  .map(
    (f, i) =>
      `${i + 1}. ${f.check_id} [${f.severity}] — ${f.title}\n   file: ${f.safe_evidence_file ?? '(metadata)'}\n   snippet: ${f.safe_snippet ? f.safe_snippet.slice(0, 200) : '(none)'}\n   fix: ${f.fix_summary}`,
  )
  .join('\n\n')}

Write the post. Return JSON wrapped in <output>…</output>.`;

    const result = await llm.complete<BlogPayload>(
      {
        task: 'content_blog',
        system,
        user,
        schema: BlogSchema,
        cacheable: true,
        maxOutputTokens: 4096,
        temperature: 0.5,
      },
      { brandId: ctx.brandId, supabase: ctx.supabase },
    );

    // Confidence heuristic
    const hasFrontmatter = result.output.mdx.startsWith('---');
    const hasH2 = /^##\s/m.test(result.output.mdx);
    const hasCode = /```/.test(result.output.mdx);
    const passes = hasFrontmatter && hasH2 && hasCode;
    const confidence = passes ? 0.8 : 0.5;

    return {
      payload: result.output,
      template_id: template,
      confidence_score: confidence,
      generator_cost_cents: Math.ceil(result.cost_usd * 100),
    };
  }
}
