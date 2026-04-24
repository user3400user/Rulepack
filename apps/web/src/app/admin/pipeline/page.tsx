import { createServiceClient, scoped } from '@rulepack/db';

export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

export default async function PipelineAdminPage() {
  const stats = await fetchPipelineStats();

  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Pipeline health</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Live view of the content pipeline. Toggle feature flags by editing Vercel env vars
        (`CONTENT_PIPELINE_HEALTH`, `CONTENT_META_ENABLED`, `VIDEO_GENERATOR_ENABLED`).
      </p>

      <section className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat title="Pipeline status" value={stats.health} />
        <Stat title="Meta-angle" value={stats.metaEnabled ? 'on' : 'off'} />
        <Stat title="Video gen" value={stats.videoEnabled ? 'on' : 'off'} />
        <Stat title="Generating" value={stats.generating} hint="in flight" />
        <Stat title="Queue" value={stats.awaiting} hint="awaiting approval" />
        <Stat title="Failed (7d)" value={stats.failed7d} hint="hard-stopped" />
        <Stat title="Published (7d)" value={stats.published7d} />
        <Stat title="Approval rate (30d)" value={`${stats.approvalRate30d}%`} />
        <Stat title="Auto-discard rate (30d)" value={`${stats.autoDiscardRate30d}%`} />
      </section>

      <section className="mt-10 rounded-lg border border-border p-6">
        <h2 className="font-mono text-sm uppercase tracking-wider text-muted-foreground">
          Failure breakdown (7d)
        </h2>
        {stats.failureReasons.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No failures this week.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {stats.failureReasons.map((row) => (
              <li key={row.reason} className="flex items-center justify-between py-2 font-mono text-xs">
                <span>{row.reason}</span>
                <span>{row.count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

interface PipelineStats {
  health: string;
  metaEnabled: boolean;
  videoEnabled: boolean;
  generating: number;
  awaiting: number;
  failed7d: number;
  published7d: number;
  approvalRate30d: number;
  autoDiscardRate30d: number;
  failureReasons: Array<{ reason: string; count: number }>;
}

async function fetchPipelineStats(): Promise<PipelineStats> {
  if (!BRAND_ID) {
    return emptyStats();
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);
  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const since30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const [generating, awaiting, failed, published, approved30, discarded30, all30, failureDetail] =
    await Promise.all([
      db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'generating' as never),
      db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'awaiting_approval' as never),
      db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'failed' as never).gt('created_at', since7d),
      db.from('publishing_jobs').select('*', { count: 'exact', head: true }).eq('status', 'published').gt('posted_at', since7d),
      db.from('content_assets').select('*', { count: 'exact', head: true }).in('status', ['approved', 'published'] as never).gt('created_at', since30d),
      db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'discarded' as never).gt('created_at', since30d),
      db.from('content_assets').select('*', { count: 'exact', head: true }).gt('created_at', since30d),
      db.from('content_assets').select('failed_reason').eq('status', 'failed' as never).gt('created_at', since7d).limit(20),
    ]);

  const approvedCount = approved30.count ?? 0;
  const discardedCount = discarded30.count ?? 0;
  const totalCount = all30.count ?? 0;

  const approvalRate = totalCount === 0 ? 0 : Math.round((approvedCount / totalCount) * 100);
  const discardRate = totalCount === 0 ? 0 : Math.round((discardedCount / totalCount) * 100);

  const reasonsMap = new Map<string, number>();
  for (const row of failureDetail.data ?? []) {
    const reason = row.failed_reason ?? 'unknown';
    reasonsMap.set(reason, (reasonsMap.get(reason) ?? 0) + 1);
  }

  return {
    health: process.env.CONTENT_PIPELINE_HEALTH ?? 'healthy',
    metaEnabled: process.env.CONTENT_META_ENABLED !== '0' && process.env.CONTENT_META_ENABLED !== 'false',
    videoEnabled: process.env.VIDEO_GENERATOR_ENABLED === '1' || process.env.VIDEO_GENERATOR_ENABLED === 'true',
    generating: generating.count ?? 0,
    awaiting: awaiting.count ?? 0,
    failed7d: failed.count ?? 0,
    published7d: published.count ?? 0,
    approvalRate30d: approvalRate,
    autoDiscardRate30d: discardRate,
    failureReasons: [...reasonsMap.entries()].map(([reason, count]) => ({ reason, count })),
  };
}

function emptyStats(): PipelineStats {
  return {
    health: 'unknown',
    metaEnabled: false,
    videoEnabled: false,
    generating: 0,
    awaiting: 0,
    failed7d: 0,
    published7d: 0,
    approvalRate30d: 0,
    autoDiscardRate30d: 0,
    failureReasons: [],
  };
}

function Stat({ title, value, hint }: { title: string; value: string | number; hint?: string }) {
  return (
    <article className="rounded-lg border border-border p-4">
      <h3 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{title}</h3>
      <p className="mt-2 font-mono text-2xl tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </article>
  );
}
