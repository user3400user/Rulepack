import { createServiceClient, scoped } from '@rulepack/db';

/**
 * Snapshot of the primary kill-gate metrics. Used by /admin and future
 * `/gate-check` command to compute status against thresholds.
 */
export interface MetricsSnapshot {
  timestamp: string;
  waitlist_count: number;
  preorders_count: number;
  kit_sales_count: number;
  pro_subs_count: number;
  reviews_7d_count: number;
  reviews_avg_score_50: number | null;
  best_video_views: number;
  youtube_shorts_subs: number;
  content_assets_published_total: number;
  video_attribution_sales_30d: number;
  pipeline_failure_rate_7d: number;
}

export async function computeMetricsSnapshot(brandId: string): Promise<MetricsSnapshot> {
  const supabase = createServiceClient();
  const db = scoped(supabase, brandId);

  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [
    waitlist,
    preorders,
    kitSales,
    proSubs,
    reviews7d,
    recentScores,
    bestVideo,
    publishedTotal,
    pipelineFailures,
    pipelineAll,
  ] = await Promise.all([
    db.from('waitlist_signups').select('*', { count: 'exact', head: true }),
    db.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'paid').like('email', '%@%'),
    db.from('licenses').select('*', { count: 'exact', head: true }).eq('is_active', true),
    db.from('users').select('*', { count: 'exact', head: true }).eq('pro_tier_active', true),
    db.from('reviews').select('*', { count: 'exact', head: true }).eq('status', 'completed').gt('created_at', since7d),
    db.from('reviews').select('score').eq('status', 'completed').order('created_at', { ascending: false }).limit(50),
    db.from('metrics').select('views').eq('platform', 'youtube_shorts').order('views', { ascending: false }).limit(1),
    db.from('publishing_jobs').select('*', { count: 'exact', head: true }).eq('status', 'published'),
    db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'failed' as never).gt('created_at', since7d),
    db.from('content_assets').select('*', { count: 'exact', head: true }).gt('created_at', since7d),
  ]);

  const scores = (recentScores.data ?? []).map((r) => r.score ?? 0).filter((s) => s > 0);
  const avg = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  const failureRate =
    (pipelineAll.count ?? 0) === 0 ? 0 : (pipelineFailures.count ?? 0) / (pipelineAll.count ?? 1);

  return {
    timestamp: new Date().toISOString(),
    waitlist_count: waitlist.count ?? 0,
    preorders_count: preorders.count ?? 0,
    kit_sales_count: kitSales.count ?? 0,
    pro_subs_count: proSubs.count ?? 0,
    reviews_7d_count: reviews7d.count ?? 0,
    reviews_avg_score_50: avg,
    best_video_views: bestVideo.data?.[0]?.views ?? 0,
    youtube_shorts_subs: 0, // TODO W8: pull from YouTube Data API
    content_assets_published_total: publishedTotal.count ?? 0,
    video_attribution_sales_30d: 0, // TODO W11: UTM-tracked attribution
    pipeline_failure_rate_7d: Math.round(failureRate * 100) / 100,
    // @ts-expect-error — stored for later reference; since30d used only in future metrics
    _since30d: since30d,
  };
}
