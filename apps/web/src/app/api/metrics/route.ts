import { NextResponse } from 'next/server';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Prometheus-style metrics, gated by a shared secret.
 * Future monitoring integrations (Grafana Cloud, Betteruptime) scrape this.
 *
 * Only exposes counters + gauges — no user-identifying data.
 */
export async function GET(request: Request) {
  const expected = process.env.METRICS_SCRAPE_SECRET;
  if (expected && request.headers.get('x-metrics-secret') !== expected) {
    return new Response('unauthorized', { status: 401 });
  }

  if (!BRAND_ID) {
    return new Response('# brand misconfigured\n', { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const [waitlist, reviewsCompleted, reviewsPending, kitSales, proSubs, queue] = await Promise.all([
    db.from('waitlist_signups').select('*', { count: 'exact', head: true }),
    db.from('reviews').select('*', { count: 'exact', head: true }).eq('status', 'completed'),
    db.from('reviews').select('*', { count: 'exact', head: true }).in('status', ['pending', 'running']),
    db.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'paid'),
    db.from('users').select('*', { count: 'exact', head: true }).eq('pro_tier_active', true),
    db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'awaiting_approval' as never),
  ]);

  const lines = [
    `# HELP rulepack_waitlist_total Total waitlist signups`,
    `# TYPE rulepack_waitlist_total counter`,
    `rulepack_waitlist_total ${waitlist.count ?? 0}`,
    ``,
    `# HELP rulepack_reviews_completed_total Total completed reviews`,
    `# TYPE rulepack_reviews_completed_total counter`,
    `rulepack_reviews_completed_total ${reviewsCompleted.count ?? 0}`,
    ``,
    `# HELP rulepack_reviews_pending Reviews currently in flight`,
    `# TYPE rulepack_reviews_pending gauge`,
    `rulepack_reviews_pending ${reviewsPending.count ?? 0}`,
    ``,
    `# HELP rulepack_kit_sales_total Total paid kit orders`,
    `# TYPE rulepack_kit_sales_total counter`,
    `rulepack_kit_sales_total ${kitSales.count ?? 0}`,
    ``,
    `# HELP rulepack_pro_subs_active Active Pro subscriptions`,
    `# TYPE rulepack_pro_subs_active gauge`,
    `rulepack_pro_subs_active ${proSubs.count ?? 0}`,
    ``,
    `# HELP rulepack_approval_queue_depth Content assets awaiting approval`,
    `# TYPE rulepack_approval_queue_depth gauge`,
    `rulepack_approval_queue_depth ${queue.count ?? 0}`,
  ];

  return new Response(lines.join('\n') + '\n', {
    status: 200,
    headers: { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' },
  });
}
