import { createServiceClient, scoped } from '@rulepack/db';

export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

export default async function AdminHome() {
  const stats = await fetchStats();

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Admin</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Read-only dashboard. Use the approval queue to act on content.
      </p>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Stat title="Waitlist" value={stats.waitlist} hint="total signups" />
        <Stat title="Reviews (7d)" value={stats.recent_reviews} hint="completed last 7 days" />
        <Stat title="Avg Score" value={stats.avg_score ?? '—'} hint="last 50 completed reviews" />
        <Stat title="Kit sales" value={stats.kit_sales} hint="total paid orders" />
        <Stat title="Pro subs" value={stats.pro_subs} hint="currently active" />
        <Stat title="Queue" value={stats.pending_approvals} hint="assets awaiting approval" />
      </section>

      <section className="mt-10 grid gap-4 sm:grid-cols-2">
        <a
          href="/admin/approve"
          className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-5 hover:bg-muted"
        >
          <div>
            <h2 className="font-semibold">Approval queue</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Swipe through pending content assets.
            </p>
          </div>
          <span aria-hidden>→</span>
        </a>
        <div className="rounded-lg border border-border bg-muted/30 p-5">
          <h2 className="font-semibold">Kill-gate status</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Ships W8. Until then: manual check via <code className="font-mono text-xs">/gate-check</code>.
          </p>
        </div>
      </section>
    </main>
  );
}

interface Stats {
  waitlist: number;
  recent_reviews: number;
  avg_score: number | null;
  kit_sales: number;
  pro_subs: number;
  pending_approvals: number;
}

async function fetchStats(): Promise<Stats> {
  if (!BRAND_ID) {
    return { waitlist: 0, recent_reviews: 0, avg_score: null, kit_sales: 0, pro_subs: 0, pending_approvals: 0 };
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [waitlist, recent, avgRow, sales, pro, pending] = await Promise.all([
    db.from('waitlist_signups').select('*', { count: 'exact', head: true }),
    db.from('reviews').select('*', { count: 'exact', head: true }).eq('status', 'completed').gt('created_at', since),
    db.from('reviews').select('score').eq('status', 'completed').order('created_at', { ascending: false }).limit(50),
    db.from('orders').select('*', { count: 'exact', head: true }).eq('status', 'paid'),
    db.from('users').select('*', { count: 'exact', head: true }).eq('pro_tier_active', true),
    db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'awaiting_approval' as never),
  ]);

  const scores = (avgRow.data ?? []).map((r) => r.score ?? 0).filter((n) => n > 0);
  const avg_score = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;

  return {
    waitlist: waitlist.count ?? 0,
    recent_reviews: recent.count ?? 0,
    avg_score,
    kit_sales: sales.count ?? 0,
    pro_subs: pro.count ?? 0,
    pending_approvals: pending.count ?? 0,
  };
}

function Stat({ title, value, hint }: { title: string; value: string | number; hint: string }) {
  return (
    <article className="rounded-lg border border-border p-5">
      <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{title}</h3>
      <p className="mt-2 font-mono text-3xl tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </article>
  );
}
