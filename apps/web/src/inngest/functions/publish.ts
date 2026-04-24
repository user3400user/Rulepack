import { inngest } from '../client';
import { createServiceClient, scoped } from '@rulepack/db';
import { publishBlog } from '@/lib/publishers/blog';
import { publishXThread } from '@/lib/publishers/x';
import { publishLinkedIn } from '@/lib/publishers/linkedin';

/**
 * asset.approved → publish to the matching platform.
 * Runs on a schedule via the `scheduler` cron function (see below).
 *
 * Each platform publisher is idempotent — it uses the asset_id as the key and skips if
 * a publishing_job with status = 'published' already exists.
 */
export const publishAsset = inngest.createFunction(
  {
    id: 'publish-asset',
    name: 'Publish: send approved asset to platform',
    concurrency: { limit: 2 }, // avoid rate-limit storms on platforms
    retries: 3,
  },
  { event: 'content.publish.requested' as never },
  async ({ event }) => {
    const { asset_id, brand_id, platform } = event.data as {
      asset_id: string;
      brand_id: string;
      platform: string;
    };

    const supabase = createServiceClient();
    const db = scoped(supabase, brand_id);

    // Idempotency
    const { data: existing } = await db
      .from('publishing_jobs')
      .select('id, status, external_id')
      .eq('asset_id', asset_id)
      .eq('platform', platform)
      .maybeSingle();

    if (existing?.status === 'published') {
      return { ok: true, skipped: 'already_published', external_id: existing.external_id };
    }

    const { data: asset } = await db
      .from('content_assets')
      .select('format, template_id, payload, status')
      .eq('id', asset_id)
      .maybeSingle();

    if (!asset || asset.status !== 'approved') {
      return { ok: false, error: `asset_not_approved:${asset?.status ?? 'missing'}` };
    }

    let result: { external_id: string; external_url: string };
    try {
      switch (platform) {
        case 'blog':
          result = await publishBlog({ assetId: asset_id, payload: asset.payload, supabase, brandId: brand_id });
          break;
        case 'x_brand':
          result = await publishXThread({ payload: asset.payload });
          break;
        case 'linkedin_company':
          result = await publishLinkedIn({ payload: asset.payload });
          break;
        default:
          return { ok: false, error: `unknown_platform:${platform}` };
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      await db.from('publishing_jobs').upsert(
        {
          asset_id,
          platform,
          scheduled_at: new Date().toISOString(),
          status: 'failed',
          error: message,
        },
        { onConflict: 'asset_id,platform' },
      );
      throw err;
    }

    await db.from('publishing_jobs').upsert(
      {
        asset_id,
        platform,
        scheduled_at: new Date().toISOString(),
        posted_at: new Date().toISOString(),
        external_id: result.external_id,
        external_url: result.external_url,
        status: 'published',
      },
      { onConflict: 'asset_id,platform' },
    );

    await db.from('content_assets').update({ status: 'published' as never }).eq('id', asset_id);

    return { ok: true, platform, external_id: result.external_id, url: result.external_url };
  },
);
