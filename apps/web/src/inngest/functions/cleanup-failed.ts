import { inngest } from '../client';
import { createServiceClient, scoped } from '@rulepack/db';

/**
 * Nightly cron: hard-delete content_assets that failed >30 days ago.
 * Keeps recent failures (for debugging) but prevents unbounded accumulation.
 */
export const cleanupFailedAssets = inngest.createFunction(
  {
    id: 'cleanup-failed-assets',
    name: 'Cleanup: hard-delete old failed assets',
    retries: 1,
  },
  { cron: '0 4 * * *' }, // daily 04:00 UTC
  async () => {
    const brandId = process.env.NEXT_PUBLIC_BRAND_ID;
    if (!brandId) return { ok: false, error: 'brand_misconfigured' };

    const supabase = createServiceClient();
    const db = scoped(supabase, brandId);

    const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const { data: toDelete } = await db
      .from('content_assets')
      .select('id, storage_path')
      .eq('status', 'failed' as never)
      .lt('created_at', cutoff)
      .limit(200);

    if (!toDelete || toDelete.length === 0) return { ok: true, deleted: 0 };

    const storagePaths = toDelete.map((a) => a.storage_path).filter((p): p is string => Boolean(p));
    if (storagePaths.length > 0) {
      await supabase.storage.from('content-assets').remove(storagePaths).catch(() => {
        /* best effort */
      });
    }

    await db
      .from('content_assets')
      .delete()
      .in(
        'id',
        toDelete.map((a) => a.id),
      );

    return { ok: true, deleted: toDelete.length };
  },
);
