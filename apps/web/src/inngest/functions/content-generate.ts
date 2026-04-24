import { inngest } from '../client';
import { createServiceClient, scoped } from '@rulepack/db';
import { generators } from '@rulepack/content-pipeline';
import type { ContentSeed } from '@rulepack/content-pipeline/generators';

/**
 * content.generate.requested → runs the matching generator and stores a content asset.
 * One function handles all formats — the generator registry picks the impl by format name.
 */
export const contentGenerate = inngest.createFunction(
  {
    id: 'content-generate',
    name: 'Content: generate asset',
    concurrency: { limit: 5 },
    retries: 0,
  },
  { event: 'content.generate.requested' },
  async ({ event }) => {
    const { seed_id, review_id, brand_id, format } = event.data as {
      seed_id: string;
      review_id: string;
      brand_id: string;
      format: string;
      anonymized_findings: ContentSeed['anonymized_findings'];
      score: number;
      hook_candidates: string[];
      story_beats: ContentSeed['story_beats'];
    };

    const generator = generators.GENERATORS[format as keyof typeof generators.GENERATORS];
    if (!generator) {
      return { ok: false, error: `unknown_format:${format}` };
    }

    const supabase = createServiceClient();
    const db = scoped(supabase, brand_id);

    const seed: ContentSeed = {
      seed_id,
      review_id,
      score: (event.data as { score: number }).score,
      hook_candidates: (event.data as { hook_candidates: string[] }).hook_candidates,
      story_beats: (event.data as { story_beats: ContentSeed['story_beats'] }).story_beats,
      anonymized_findings: (event.data as { anonymized_findings: ContentSeed['anonymized_findings'] })
        .anonymized_findings,
    };

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rulepack.io';

    let result;
    try {
      result = await generator.generate(seed, {
        brandId: brand_id,
        supabase,
        siteUrl,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await db.from('content_assets').insert({
        seed_id,
        format: generator.format as never,
        template_id: 'error',
        status: 'failed',
        failed_reason: message,
        payload: {},
      });
      return { ok: false, error: message };
    }

    // Confidence-based routing
    const status =
      result.confidence_score >= 0.85 ? 'approved' : result.confidence_score >= 0.55 ? 'awaiting_approval' : 'discarded';

    await db.from('content_assets').insert({
      seed_id,
      format: generator.format as never,
      template_id: result.template_id,
      status: status as never,
      confidence_score: result.confidence_score,
      payload: result.payload as never,
      generator_cost_cents: result.generator_cost_cents,
    });

    return {
      ok: true,
      format,
      status,
      confidence: result.confidence_score,
      cost_cents: result.generator_cost_cents,
    };
  },
);
