import { inngest } from '../client';
import { createServiceClient, scoped } from '@rulepack/db';
import { anonymization } from '@rulepack/content-pipeline';

/**
 * review.completed → produces an anonymized content seed and fans out generator events.
 *
 * Gated on:
 *   - consent_content_use = true
 *   - at least one finding with severity in (critical, high) that clears double-gate
 *   - CONTENT_PIPELINE_HEALTH != 'degraded'
 *   - CONTENT_META_ENABLED (D10 flip) enforced at publish-time, not here
 *
 * Phase 1a (now): produces text + image assets (og_card, twitter_thread, blog_post,
 * linkedin_post, reddit_draft).
 * Phase 1b (W7+): adds video_short.
 */
export const contentExtract = inngest.createFunction(
  {
    id: 'content-extract',
    name: 'Content: extract anonymized seed + fan-out',
    concurrency: { limit: 3 },
    retries: 0,
  },
  { event: 'review.completed' },
  async ({ event, step }) => {
    const { review_id, brand_id, consent_content_use, score } = event.data;

    if (!consent_content_use) return { ok: true, skipped: 'no_consent' };
    if (process.env.CONTENT_PIPELINE_HEALTH === 'degraded') {
      return { ok: true, skipped: 'pipeline_degraded' };
    }

    const supabase = createServiceClient();
    const db = scoped(supabase, brand_id);

    const { data: findings } = await db
      .from('findings')
      .select('id, check_id, severity, category, title, evidence_file, evidence_snippet, fix_suggestion, is_top3, confidence')
      .eq('review_id', review_id)
      .in('severity', ['critical', 'high']);

    const highSeverity = findings ?? [];
    if (highSeverity.length === 0) return { ok: true, skipped: 'no_high_severity_findings' };

    const anonymized = await step.run('anonymize-findings', async () => {
      const results = await Promise.all(
        highSeverity.map((f) =>
          anonymization.anonymize(
            {
              finding_id: f.id,
              check_id: f.check_id,
              severity: f.severity,
              title: f.title,
              evidence_file: f.evidence_file,
              evidence_snippet: f.evidence_snippet,
            },
            { brandId: brand_id, reviewId: review_id, supabase },
          ),
        ),
      );
      return results.filter((r) => r.passed);
    });

    if (anonymized.length === 0) {
      await db.from('content_seeds').insert({
        review_id,
        anonymization_passed: false,
        score,
        hook_candidates: [],
        story_beats: [],
        chosen_finding_ids: [],
      });
      return { ok: true, skipped: 'all_findings_rejected_by_gates' };
    }

    const findingMap = new Map(highSeverity.map((f) => [f.id, f]));
    const chosen = anonymized.slice(0, 3).map((a) => {
      const orig = findingMap.get(a.finding_id)!;
      return {
        finding_id: a.finding_id,
        check_id: orig.check_id,
        severity: orig.severity,
        title: orig.title,
        safe_evidence_file: a.safe_evidence_file ?? null,
        safe_snippet: a.safe_snippet ?? null,
        fix_summary: orig.fix_suggestion ?? 'See solution library.',
      };
    });

    const topTitle = chosen[0]?.title ?? '';
    const hookCandidates = [
      `Your Claude setup has a ${chosen[0]?.severity ?? 'critical'} issue you don't know about.`,
      `Claude Setup Score: ${score}/100`,
      topTitle ? `We found "${topTitle}" in this setup.` : `We ran a review. Here's what turned up.`,
    ];

    const storyBeats = [
      { type: 'hook' as const, text: hookCandidates[0] ?? '', timing_seconds: 4 },
      { type: 'problem' as const, text: topTitle, timing_seconds: 20 },
      { type: 'solution' as const, text: chosen[0]?.fix_summary ?? '', timing_seconds: 20 },
      { type: 'cta' as const, text: 'Scan yours free at rulepack.io', timing_seconds: 5 },
    ];

    const { data: seed } = await db
      .from('content_seeds')
      .insert({
        review_id,
        anonymization_passed: true,
        score,
        hook_candidates: hookCandidates,
        story_beats: storyBeats,
        chosen_finding_ids: chosen.map((c) => c.finding_id),
      })
      .select('id')
      .single();

    if (!seed) throw new Error('content_seeds insert returned no id');

    const formats: Array<'og_card' | 'twitter_thread' | 'blog_post' | 'linkedin_post' | 'reddit_draft'> = [
      'og_card',
      'twitter_thread',
      'blog_post',
      'linkedin_post',
      'reddit_draft',
    ];

    await inngest.send(
      formats.map((format) => ({
        name: 'content.generate.requested' as const,
        data: {
          seed_id: seed.id,
          review_id,
          brand_id,
          format,
          anonymized_findings: chosen,
          score,
          hook_candidates: hookCandidates,
          story_beats: storyBeats,
        },
      })),
    );

    return {
      ok: true,
      seed_id: seed.id,
      generators_fanned_out: formats.length,
      anonymized_count: anonymized.length,
    };
  },
);
