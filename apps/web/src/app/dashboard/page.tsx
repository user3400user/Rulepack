import type { Metadata } from 'next';
import Link from 'next/link';
import { cookies } from 'next/headers';
import { createServerClient, scoped } from '@rulepack/db';
import { NextActionCard } from '@/components/dashboard/next-action-card';
import { StatCard } from '@/components/dashboard/stat-card';
import { ActivityFeed } from '@/components/dashboard/activity-feed';
import { ReviewTrend } from '@/components/dashboard/review-trend';
import { RecommendedKits } from '@/components/dashboard/recommended-kits';

export const metadata: Metadata = {
  title: 'Dashboard',
};

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

export default async function DashboardHome() {
  const cookieStore = await cookies();
  const supabase = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: (name, value, options) => {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // read-only context, ignore
      }
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const db = scoped(supabase, BRAND_ID);

  const [reviewsResp, licensesResp, ordersResp, userRowResp] = await Promise.all([
    db
      .from('reviews')
      .select('id, share_token, score, status, started_at, completed_at, source_type')
      .eq('user_id', user?.id ?? '')
      .order('created_at', { ascending: false })
      .limit(12),
    db
      .from('licenses')
      .select('id, kit_id, is_active, activated_at, created_at, revoked_at, kit:kits(slug, name)')
      .eq('user_id', user?.id ?? '')
      .order('created_at', { ascending: false }),
    db
      .from('orders')
      .select('id, status, amount_chf, created_at, kit_id, kit:kits(slug, name)')
      .eq('user_id', user?.id ?? '')
      .order('created_at', { ascending: false })
      .limit(5),
    db
      .from('users')
      .select('pro_tier_active, pro_tier_expires_at, trial_ends_at')
      .eq('id', user?.id ?? '')
      .maybeSingle(),
  ]);

  const reviews = reviewsResp.data ?? [];
  const completedReviews = reviews.filter((r) => r.status === 'completed' && r.score !== null);
  const latestReview = completedReviews[0];
  const licenses = (licensesResp.data ?? []).filter((l) => l.is_active);
  const orders = ordersResp.data ?? [];
  const userRow = userRowResp.data;

  const hasProActive =
    !!userRow?.pro_tier_active &&
    (!userRow.pro_tier_expires_at || new Date(userRow.pro_tier_expires_at) > new Date());

  const nextAction = computeNextAction({
    hasReview: completedReviews.length > 0,
    hasKit: licenses.length > 0,
    hasProActive,
    latestScore: latestReview?.score ?? null,
    latestShareToken: latestReview?.share_token ?? null,
  });

  const scoreDelta =
    completedReviews.length >= 2 && completedReviews[0] && completedReviews[1]
      ? (completedReviews[0].score ?? 0) - (completedReviews[1].score ?? 0)
      : null;

  return (
    <main className="px-6 py-10 lg:px-10">
      <header className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Dashboard
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {user?.email ? `Welcome back, ${user.email.split('@')[0]}.` : 'Welcome back.'}
          </h1>
        </div>
        <div className="flex gap-3">
          <Link
            href="/review"
            className="inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
          >
            New review
          </Link>
          <Link
            href="/dashboard/library"
            className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-sm transition hover:border-foreground"
          >
            Browse library
          </Link>
        </div>
      </header>

      <NextActionCard action={nextAction} />

      <section aria-labelledby="stats" className="mt-10">
        <h2 id="stats" className="sr-only">
          Account stats
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Reviews"
            value={completedReviews.length.toString()}
            hint={
              completedReviews.length === 0
                ? 'Run your first review'
                : `${reviews.length - completedReviews.length} in progress`
            }
            href={completedReviews.length > 0 ? '/dashboard/reviews' : '/review'}
          />
          <StatCard
            label="Latest score"
            value={latestReview ? `${latestReview.score}/100` : '—'}
            hint={
              latestReview && scoreDelta !== null
                ? scoreDelta > 0
                  ? `+${scoreDelta} from last review`
                  : scoreDelta < 0
                    ? `${scoreDelta} from last review`
                    : 'No change since last review'
                : latestReview
                  ? 'Run again to track change'
                  : 'No reviews yet'
            }
            tone={
              latestReview && latestReview.score !== null
                ? latestReview.score < 40
                  ? 'bad'
                  : latestReview.score < 70
                    ? 'warn'
                    : 'good'
                : 'neutral'
            }
            href={latestReview?.share_token ? `/r/${latestReview.share_token}` : '/review'}
          />
          <StatCard
            label="Kits"
            value={licenses.length.toString()}
            hint={licenses.length === 0 ? 'No kits yet' : 'Installed & ready'}
            href="/dashboard/kits"
          />
          <StatCard
            label="Pro"
            value={hasProActive ? 'Active' : 'Free'}
            hint={
              hasProActive
                ? userRow?.pro_tier_expires_at
                  ? `Renews ${formatDate(userRow.pro_tier_expires_at)}`
                  : 'Recurring'
                : 'Upgrade to unlock all findings'
            }
            tone={hasProActive ? 'good' : 'neutral'}
            href="/dashboard/billing"
          />
        </div>
      </section>

      <section aria-labelledby="score-trend" className="mt-10 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2
            id="score-trend"
            className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground"
          >
            Score trend
          </h2>
          <ReviewTrend
            reviews={completedReviews.map((r) => ({
              id: r.id as string,
              score: r.score as number,
              at: (r.completed_at ?? r.started_at) as string,
              shareToken: r.share_token as string,
            }))}
          />
        </div>
        <div>
          <h2 className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Activity
          </h2>
          <ActivityFeed items={buildActivityFeed({ reviews, licenses, orders })} />
        </div>
      </section>

      <section aria-labelledby="recommended" className="mt-10">
        <h2
          id="recommended"
          className="mb-3 font-mono text-xs uppercase tracking-widest text-muted-foreground"
        >
          Recommended for you
        </h2>
        <RecommendedKits
          hasReview={!!latestReview}
          hasSecurityKit={licenses.some(
            (l) => (l.kit as unknown as { slug: string } | null)?.slug === 'security-baseline',
          )}
          hasFoundersKit={licenses.some(
            (l) => (l.kit as unknown as { slug: string } | null)?.slug === 'founders-os',
          )}
        />
      </section>

      <section
        aria-labelledby="weekly-digest"
        className="mt-10 rounded-lg border border-border bg-muted/20 p-6"
      >
        <h2 id="weekly-digest" className="text-lg font-semibold">
          Weekly digest — coming Sundays
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          3-minute read: what shipped in the rubric, what changed in Claude Code, and 1-2 vetted
          community patterns. First issue goes out Sunday after launch.
        </p>
        <Link
          href="/dashboard/updates"
          className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-foreground hover:underline"
        >
          See archive →
        </Link>
      </section>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

interface ActivityItemInput {
  reviews: Array<{
    id: string;
    status: string;
    score: number | null;
    started_at: string | null;
    completed_at: string | null;
    share_token: string;
  }>;
  licenses: Array<{ id: string; created_at: string; activated_at: string | null; kit: unknown }>;
  orders: Array<{
    id: string;
    status: string;
    amount_chf: number;
    created_at: string;
    kit: unknown;
  }>;
}

interface ActivityItem {
  id: string;
  kind: 'review' | 'install' | 'order';
  at: string;
  title: string;
  href?: string;
}

function buildActivityFeed({ reviews, licenses, orders }: ActivityItemInput): ActivityItem[] {
  const items: ActivityItem[] = [];
  for (const r of reviews) {
    const at = r.completed_at ?? r.started_at;
    if (!at) continue;
    items.push({
      id: `review:${r.id}`,
      kind: 'review',
      at,
      title:
        r.status === 'completed' && r.score !== null
          ? `Review completed — ${r.score}/100`
          : `Review ${r.status}`,
      href: r.share_token ? `/r/${r.share_token}` : undefined,
    });
  }
  for (const l of licenses) {
    const kit = l.kit as { slug: string; name: string } | null;
    items.push({
      id: `install:${l.id}`,
      kind: 'install',
      at: l.activated_at ?? l.created_at,
      title: `Kit ready — ${kit?.name ?? 'Rulepack kit'}`,
      href: '/dashboard/kits',
    });
  }
  for (const o of orders) {
    const kit = o.kit as { slug: string; name: string } | null;
    items.push({
      id: `order:${o.id}`,
      kind: 'order',
      at: o.created_at,
      title: `Purchase — ${kit?.name ?? 'Rulepack'} · CHF ${(o.amount_chf / 100).toFixed(0)}`,
    });
  }
  return items
    .filter((i) => !!i.at)
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 6);
}

function computeNextAction(input: {
  hasReview: boolean;
  hasKit: boolean;
  hasProActive: boolean;
  latestScore: number | null;
  latestShareToken: string | null;
}):
  | { kind: 'run-first-review' }
  | { kind: 'install-security-kit'; shareToken?: string }
  | { kind: 'install-founders-kit'; shareToken?: string }
  | { kind: 're-review'; shareToken: string }
  | { kind: 'browse-library' }
  | { kind: 'upgrade-pro' } {
  if (!input.hasReview) {
    return { kind: 'run-first-review' };
  }
  if (input.latestScore !== null && input.latestScore < 50 && !input.hasKit) {
    return { kind: 'install-security-kit', shareToken: input.latestShareToken ?? undefined };
  }
  if (input.hasReview && !input.hasKit) {
    return { kind: 'install-founders-kit', shareToken: input.latestShareToken ?? undefined };
  }
  if (input.hasKit && !input.hasProActive) {
    return { kind: 'upgrade-pro' };
  }
  if (input.hasKit && input.latestShareToken) {
    return { kind: 're-review', shareToken: input.latestShareToken };
  }
  return { kind: 'browse-library' };
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}
