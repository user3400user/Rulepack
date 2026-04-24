import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Uuid } from '@rulepack/db';
import { TrackedLLM } from '../llm/tracked.js';

/**
 * Second anonymization pass — LLM judge.
 *
 * Looks at the snippet (+ context) and decides if anything about it is personally or
 * organizationally identifiable. If yes → reject. If mostly yes → suggest a redaction and
 * return the redacted version.
 *
 * The LLM sees findings in isolation (no review-ids, no repo-refs) to avoid leaking
 * additional context back into its judgment.
 */

const JudgeSchema = z.object({
  verdict: z.enum(['pass', 'scrub', 'reject']),
  reason: z.string().min(3).max(200),
  scrubbed_snippet: z.string().max(2000).optional(),
});

export type AnonymizationJudgeResult = z.infer<typeof JudgeSchema>;

const SYSTEM_PROMPT = `You are an anonymization judge for Rulepack content generation.
Your only job is to decide whether a single code/text snippet from a user-submitted review
can safely appear in marketing content (short-form videos, social posts, blog).

Verdicts:
- "pass": snippet is safe as-is. Use when nothing in the text could plausibly identify a
  specific person, company, repository, customer, or internal system.
- "scrub": snippet is safe after minimal redaction. Return the redacted version in
  "scrubbed_snippet". Replace identifying tokens with generic placeholders (e.g. Acme ->
  Example, bob@acme.com -> user@example.com, AcmeClient -> ExampleClient). Keep syntax
  intact.
- "reject": snippet is not safe. Too identifiable, too sensitive, or too much rework needed.

Be strict. False negatives (letting an identifiable snippet through) are worse than false
positives (over-rejecting).

Identifiable markers include: company names, product names, domain names, email addresses,
person names, repository names, file paths with /Users/<name> or /home/<name>, API hostnames,
and distinctive PascalCase identifiers.

Output: one JSON object matching the schema. Nothing else.`;

export interface JudgeInput {
  check_id: string;
  severity: string;
  title: string;
  snippet?: string | null;
  evidence_file?: string | null;
}

export async function llmJudge(
  input: JudgeInput,
  ctx: {
    brandId: Uuid;
    reviewId: Uuid;
    supabase: SupabaseClient<Database>;
    llm?: TrackedLLM;
  },
): Promise<AnonymizationJudgeResult> {
  const llm = ctx.llm ?? new TrackedLLM();

  const result = await llm.complete<AnonymizationJudgeResult>(
    {
      task: 'anonymization',
      system: SYSTEM_PROMPT,
      user: `Finding context:
- Check ID: ${input.check_id}
- Severity: ${input.severity}
- Title: ${input.title}
- Evidence file: ${input.evidence_file ?? '(none)'}

Snippet (quoted verbatim from the user's code):
\`\`\`
${input.snippet ?? '(no snippet — metadata-only finding)'}
\`\`\`

Make a verdict. Respond with JSON only, wrapped in <output>…</output> tags.`,
      schema: JudgeSchema,
      cacheable: true,
      maxOutputTokens: 512,
      temperature: 0.0,
    },
    { brandId: ctx.brandId, reviewId: ctx.reviewId, supabase: ctx.supabase },
  );

  return result.output;
}
