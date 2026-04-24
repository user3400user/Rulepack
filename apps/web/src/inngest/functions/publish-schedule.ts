import { inngest } from '../client';
import { createServiceClient, scoped } from '@rulepack/db';

/**
 * Cron: every 10 minutes, look for approved assets that haven't been scheduled
 * and create publishing_jobs for them, distributed across platform-specific slots.
 *
 * For now (Phase 1a): schedule immediately to the next unclaimed slot, with jitter.
 * Phase 1b: load scheduling.yaml and distribute across day windows.
 */
export const publishSchedule = inngest.createFunction(
  {
    id: 'publish-schedule',
    name: 'Publish: schedule approved assets',
    retries: 1,
  },
  { cron: '*/10 * * * *' },
  async ({ step }) => {
    const brandId = process.env.NEXT_PUBLIC_BRAND_ID;
    if (!brandId) return { ok: false, error: 'brand_misconfigured' };

    const supabase = createServiceClient();
    const db = scoped(supabase, brandId);

    // Find approved assets without a publishing_job yet, per platform.
    // Format → platform map (Phase 1a subset).
    const FORMAT_TO_PLATFORMS: Record<string, string[]> = {
      og_card: [], // OG cards are embedded, not posted
      twitter_thread: ['x_brand'],
      linkedin_post: ['linkedin_company'],
      blog_post: ['blog'],
      reddit_draft: [], // drafts are never auto-posted
    };

    const { data: approved } = await db
      .from('content_assets')
      .select('id, format')
      .eq('status', 'approved')
      .limit(50);

    const scheduled: Array<{ asset_id: string; platform: string }> = [];

    for (const asset of approved ?? []) {
      const platforms = FORMAT_TO_PLATFORMS[asset.format] ?? [];
      for (const platform of platforms) {
        const { data: existing } = await db
          .from('publishing_jobs')
          .select('id')
          .eq('asset_id', asset.id)
          .eq('platform', platform)
          .maybeSingle();
        if (existing) continue;

        const scheduledAt = nextSlot(platform);
        await db.from('publishing_jobs').insert({
          asset_id: asset.id,
          platform,
          scheduled_at: scheduledAt.toISOString(),
          status: 'scheduled',
        });
        scheduled.push({ asset_id: asset.id, platform });
      }
    }

    // Fire publish events for jobs whose scheduled_at is in the past.
    const now = new Date().toISOString();
    const { data: due } = await db
      .from('publishing_jobs')
      .select('id, asset_id, platform')
      .eq('status', 'scheduled')
      .lte('scheduled_at', now)
      .limit(10);

    if (due && due.length > 0) {
      await step.run('emit-publish-events', async () => {
        await inngest.send(
          due.map((job) => ({
            name: 'content.publish.requested' as never,
            data: { asset_id: job.asset_id, brand_id: brandId, platform: job.platform },
          })),
        );
      });
    }

    return { ok: true, scheduled_count: scheduled.length, fired_count: due?.length ?? 0 };
  },
);

function nextSlot(platform: string): Date {
  const now = Date.now();
  const jitterMs = Math.floor(Math.random() * 90 * 60 * 1000);
  const delayMs =
    platform === 'blog'
      ? 5 * 60 * 1000 // 5 min
      : 30 * 60 * 1000; // 30 min default
  return new Date(now + delayMs + jitterMs);
}
