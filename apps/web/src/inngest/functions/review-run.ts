import { inngest } from '../client';
import { createServiceClient, scoped } from '@rulepack/db';
import { runReview } from '@rulepack/content-pipeline/review';
import { TrackedLLM, DailyCapExceededError } from '@rulepack/content-pipeline/llm';
import { fetchGithubClaudeDir } from '@/lib/github';
import { fetchZipFromStorage } from '@/lib/storage';

/**
 * review.requested → runs the 3-pass review pipeline, writes findings + score.
 * Fires review.completed on success, review.failed on error.
 *
 * Idempotency: keyed on review_id. Retries: 0 (failures do not retry — cost spiral risk).
 */
export const reviewRun = inngest.createFunction(
  {
    id: 'review-run',
    name: 'Review: run 3-pass pipeline',
    concurrency: { limit: 5 },
    retries: 0,
  },
  { event: 'review.requested' },
  async ({ event, step }) => {
    const { review_id, brand_id, source_type, source_ref } = event.data;

    const supabase = createServiceClient();
    const db = scoped(supabase, brand_id);

    // Step 1: mark running
    await step.run('mark-running', async () => {
      await db
        .from('reviews')
        .update({ status: 'running', started_at: new Date().toISOString() })
        .eq('id', review_id);
    });

    // Step 2: fetch source (GitHub or storage)
    const files = await step.run('fetch-source', async () => {
      if (source_type === 'github') {
        return await fetchGithubClaudeDir(source_ref);
      }
      return await fetchZipFromStorage(source_ref);
    });

    if (files.size === 0) {
      await db
        .from('reviews')
        .update({
          status: 'failed',
          failed_reason: 'No .claude/ directory found at source.',
          completed_at: new Date().toISOString(),
        })
        .eq('id', review_id);

      await inngest.send({
        name: 'review.failed',
        data: { review_id, brand_id, reason: 'empty_source' },
      });
      return { ok: false, reason: 'empty_source' };
    }

    // Step 3: run 3-pass pipeline
    const llm = new TrackedLLM();
    let result: Awaited<ReturnType<typeof runReview>>;
    try {
      result = await runReview(
        { files, sourceRef: source_ref },
        { brandId: brand_id, reviewId: review_id, supabase, llm },
      );
    } catch (err) {
      const reason =
        err instanceof DailyCapExceededError ? 'daily_cap_exceeded' : 'pipeline_error';
      const message = err instanceof Error ? err.message : String(err);

      await db
        .from('reviews')
        .update({
          status: 'failed',
          failed_reason: `${reason}: ${message}`,
          completed_at: new Date().toISOString(),
        })
        .eq('id', review_id);

      await inngest.send({
        name: 'review.failed',
        data: { review_id, brand_id, reason },
      });
      throw err;
    }

    // Step 4: persist findings
    await step.run('persist-findings', async () => {
      const rows = result.ranked.findings.map((f) => ({
        review_id,
        check_id: f.check_id,
        category: inferCategoryFromCheckId(f.check_id),
        severity: f.severity,
        title: f.title,
        evidence_file: f.evidence.file_path,
        evidence_line_start: f.evidence.line_start ?? null,
        evidence_line_end: f.evidence.line_end ?? null,
        evidence_snippet: f.evidence.snippet ?? null,
        fix_suggestion: f.fix_summary,
        fix_code_diff: f.fix_code_diff ?? null,
        confidence: f.confidence,
        is_top3: f.is_top3,
        is_validated: true,
      }));

      if (rows.length > 0) {
        await db.from('findings').insert(rows);
      }
    });

    // Step 5: mark completed
    const { data: review } = await db
      .from('reviews')
      .update({
        status: 'completed',
        score: result.score,
        completed_at: new Date().toISOString(),
      })
      .eq('id', review_id)
      .select('consent_content_use')
      .single();

    // Step 6: fire review.completed — content pipeline picks this up if consent
    await inngest.send({
      name: 'review.completed',
      data: {
        review_id,
        brand_id,
        score: result.score,
        consent_content_use: Boolean(review?.consent_content_use),
      },
    });

    return {
      ok: true,
      score: result.score,
      findings_count: result.findings.length,
      validation_dropped: result.validation_dropped.length,
      total_cost_usd: result.total_cost_usd,
    };
  },
);

function inferCategoryFromCheckId(checkId: string): string {
  const prefix = checkId.split('-')[0];
  switch (prefix) {
    case 'SEC': return 'security';
    case 'MEM': return 'memory';
    case 'RUL': return 'rules';
    case 'CMD': return 'commands';
    case 'HOK': return 'hooks';
    case 'MCP': return 'mcp';
    case 'SET': return 'settings';
    case 'AP': return 'anti_patterns';
    default: return 'other';
  }
}
