import { inngest } from '../client';
import { createServiceClient, scoped } from '@rulepack/db';
import { TrackedLLM } from '@rulepack/content-pipeline/llm';
import { z } from 'zod';

/**
 * Sunday cron: assemble next newsletter issue from the week's reviews + library updates.
 *
 * Produces a draft (status='draft'). The founder reviews + sends manually — never auto-send.
 * This is the recurring commitment that makes Pro valuable (F8 — Update Pipeline).
 */

const IssueSchema = z.object({
  subject: z.string().min(20).max(150),
  preview_text: z.string().min(30).max(200),
  mdx_body: z.string().min(1000).max(20000),
});

export const newsletterBuild = inngest.createFunction(
  {
    id: 'newsletter-build',
    name: 'Newsletter: build next issue draft',
    retries: 1,
  },
  { cron: '0 14 * * 0' }, // Sundays 14:00 UTC = 16:00 CET — before the Sunday review slot
  async () => {
    const brandId = process.env.NEXT_PUBLIC_BRAND_ID;
    if (!brandId) return { ok: false, error: 'brand_misconfigured' };

    const supabase = createServiceClient();
    const db = scoped(supabase, brandId);

    // Find next issue number
    const { data: lastIssue } = await db
      .from('newsletter_issues')
      .select('issue_number')
      .order('issue_number', { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextIssueNumber = (lastIssue?.issue_number ?? 0) + 1;

    // Pull last-7-days activity
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [reviewsThisWeek, newSolutions, topFindings] = await Promise.all([
      db.from('reviews').select('id, score, completed_at').eq('status', 'completed').gt('completed_at', since),
      db.from('solutions').select('id, title, category').gt('created_at', since),
      db
        .from('findings')
        .select('check_id, severity, category')
        .in('severity', ['critical', 'high'])
        .gt('created_at', since)
        .limit(200),
    ]);

    const findingFrequency = new Map<string, number>();
    for (const f of topFindings.data ?? []) {
      findingFrequency.set(f.check_id, (findingFrequency.get(f.check_id) ?? 0) + 1);
    }
    const topFive = [...findingFrequency.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([checkId, count]) => ({ checkId, count }));

    const llm = new TrackedLLM();
    const generated = await llm.complete(
      {
        task: 'content_newsletter',
        cacheable: true,
        system: `You write "This Week in Claude Code", a Sunday newsletter from Rulepack.

Voice: concise, data-informed, no fluff. Brand-written (no "I" / no founder). Plain MDX.

Structure (keep short, everything MUST fit in ~800 words total):
1. Opening — one-sentence framing of the week
2. Section "This week's most-found issues": numbered list of the top 5 check_ids with counts,
   a one-line interpretation of what it says about setups in the wild
3. Section "New in the Rulepack library": up to 3 newly-published solutions with their
   addresses_checks — if there are none this week, say so plainly
4. Section "Claude Code ecosystem notes": leave as TODO placeholder (founder fills manually
   each week from their own reading)
5. CTA — link to /review or /pro, one sentence

Output the MDX content (including YAML frontmatter at top with title, description, date)
plus a catchy subject (max 80 chars) and preview text (80-160 chars).`,
        user: `Issue #${nextIssueNumber}
Reviews this week: ${reviewsThisWeek.data?.length ?? 0}
New library solutions: ${newSolutions.data?.length ?? 0}
Top findings: ${JSON.stringify(topFive)}

Generate the issue. Return JSON wrapped in <output> tags: { "subject": "...", "preview_text": "...", "mdx_body": "..." }`,
        schema: IssueSchema,
        maxOutputTokens: 4096,
        temperature: 0.4,
      },
      { brandId, supabase },
    );

    await db.from('newsletter_issues').insert({
      issue_number: nextIssueNumber,
      subject: generated.output.subject,
      preview_text: generated.output.preview_text,
      mdx_body: generated.output.mdx_body,
      status: 'draft',
    });

    return {
      ok: true,
      issue_number: nextIssueNumber,
      review_count: reviewsThisWeek.data?.length ?? 0,
      new_solutions: newSolutions.data?.length ?? 0,
      top_findings: topFive.length,
    };
  },
);
