import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { createServerClient, createServiceClient, scoped, type Solution } from '@rulepack/db';
import { JsonLd } from '@/components/json-ld';
import { pageMetadata, breadcrumbSchema } from '@/lib/seo';
import { SolutionFilterBar } from '@/components/library/solution-filter-bar';
import {
  RecommendationSection,
  type RecommendedSolution,
} from '@/components/library/recommendation-section';
import { InstallCommandBox } from '@/components/library/install-command-box';
import { ToastProvider } from '@/components/library/toast';

// Dashboard pages are per-user — cannot ISR.
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

interface PageProps {
  searchParams: Promise<{ q?: string; category?: string }>;
}

export const metadata: Metadata = pageMetadata({
  title: 'Solution Library · Rulepack',
  description:
    'Curated Claude Code solutions: hooks, guardrails, commands, memory templates. Install with one CLI command.',
  path: '/dashboard/library',
  noindex: true,
});

interface DashboardData {
  solutions: Solution[];
  installedIds: string[];
  popularity: Record<string, number>;
  recommended: RecommendedSolution[];
  review: { score: number | null; completed_at: string } | null;
}

export default async function LibraryPage({ searchParams }: PageProps) {
  const { q, category } = await searchParams;
  const data = await loadDashboardData();

  const availableCategories = Array.from(
    new Set(data.solutions.map((s) => s.category)),
  ).sort();

  return (
    <ToastProvider>
      <JsonLd
        schema={breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Dashboard', path: '/dashboard' },
          { name: 'Library', path: '/dashboard/library' },
        ])}
      />

      <main className="px-6 py-10">
        <header className="mb-8 space-y-2">
          <nav
            aria-label="Breadcrumb"
            className="font-mono text-xs text-muted-foreground"
          >
            <ol className="flex items-center gap-1.5">
              <li>
                <a href="/dashboard" className="hover:text-foreground hover:underline">
                  Dashboard
                </a>
              </li>
              <li aria-hidden>/</li>
              <li className="text-foreground">Library</li>
            </ol>
          </nav>
          <h1 className="text-2xl font-semibold tracking-tight">Solution Library</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Curated Claude Code solutions. Install with one command.
          </p>
          <div className="mt-3 max-w-md">
            <InstallCommandBox
              command="npm install -g @rulepack/cli"
              hint="One-time setup. Already installed? Skip this step."
              label="Install the Rulepack CLI"
              compact
            />
          </div>
        </header>

        {data.solutions.length === 0 ? (
          <CatalogEmpty />
        ) : (
          <div className="space-y-10">
            {data.recommended.length > 0 && data.review && (
              <RecommendationSection
                items={data.recommended}
                reviewScore={data.review.score}
                reviewCreatedAt={data.review.completed_at}
              />
            )}

            {data.recommended.length === 0 && data.review === null && <NoReviewHint />}

            <section aria-labelledby="all-solutions-heading" className="space-y-4">
              <h2
                id="all-solutions-heading"
                className="font-mono text-xs uppercase tracking-wider text-muted-foreground"
              >
                All solutions
              </h2>
              <SolutionFilterBar
                solutions={data.solutions}
                installedIds={data.installedIds}
                popularity={data.popularity}
                availableCategories={availableCategories}
                initialQuery={q}
                initialCategory={category}
              />
            </section>
          </div>
        )}
      </main>
    </ToastProvider>
  );
}

async function loadDashboardData(): Promise<DashboardData> {
  if (!BRAND_ID) {
    return { solutions: [], installedIds: [], popularity: {}, recommended: [], review: null };
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  // Fetch the user (optional — unauth users get the catalog but no recommendations).
  const cookieStore = await cookies();
  const authClient = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: () => {},
  });
  const {
    data: { user },
  } = await authClient.auth.getUser();

  const [solutionsRes, latestReview] = await Promise.all([
    db.from('solutions').select('*').eq('is_active', true).order('updated_at', { ascending: false }),
    user ? fetchLatestCompletedReview(db, user.id) : Promise.resolve(null),
  ]);

  const solutions = (solutionsRes.data ?? []) as Solution[];

  const [installedIds, popularity] = await Promise.all([
    user ? fetchInstalledIds(supabase, user.id) : Promise.resolve<string[]>([]),
    fetchPopularity(supabase),
  ]);

  const recommended = latestReview
    ? await computeRecommendations(db, solutions, latestReview.id)
    : [];

  return {
    solutions,
    installedIds,
    popularity,
    recommended,
    review: latestReview
      ? { score: latestReview.score, completed_at: latestReview.completed_at }
      : null,
  };
}

async function fetchLatestCompletedReview(
  db: ReturnType<typeof scoped>,
  userId: string,
): Promise<{ id: string; score: number | null; completed_at: string } | null> {
  const { data } = await db
    .from('reviews')
    .select('id, score, completed_at, status, user_id')
    .eq('user_id', userId)
    .eq('status', 'completed')
    .order('completed_at', { ascending: false })
    .limit(1);

  const row = (data ?? [])[0] as
    | { id: string; score: number | null; completed_at: string | null }
    | undefined;
  if (!row || !row.completed_at) return null;
  return { id: row.id, score: row.score, completed_at: row.completed_at };
}

async function computeRecommendations(
  db: ReturnType<typeof scoped>,
  solutions: Solution[],
  reviewId: string,
): Promise<RecommendedSolution[]> {
  const { data: findings } = await db
    .from('findings')
    .select('category, severity, check_id')
    .eq('review_id', reviewId);

  if (!findings || findings.length === 0) return [];

  const criticalHigh = findings.filter(
    (f) => f.severity === 'critical' || f.severity === 'high',
  );
  if (criticalHigh.length === 0) return [];

  const topCategories = new Set(criticalHigh.map((f) => f.category));
  const topCheckIds = new Set(criticalHigh.map((f) => f.check_id));

  interface Scored {
    solution: Solution;
    score: number;
    matchedChecks: string[];
  }

  const scored: Scored[] = solutions
    .map((s) => {
      const checkMatches = s.addresses_checks.filter((c) => topCheckIds.has(c));
      const categoryHit = topCategories.has(s.category);
      const score = checkMatches.length * 10 + (categoryHit ? 5 : 0);
      return { solution: s, score, matchedChecks: checkMatches };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return scored.map(({ solution, matchedChecks }) => {
    const reason =
      matchedChecks.length > 0
        ? `addresses ${matchedChecks.slice(0, 2).join(', ')}`
        : `matches ${solution.category}`;
    return { solution, reason };
  });
}

async function fetchInstalledIds(
  supabase: ReturnType<typeof createServiceClient>,
  userId: string,
): Promise<string[]> {
  const { data } = await supabase
    .from('audit_log' as never)
    .select('target_id')
    .eq('brand_id', BRAND_ID)
    .eq('actor_id', userId)
    .eq('action', 'solution.installed')
    .eq('target_type', 'solution')
    .limit(500);

  const rows = (data ?? []) as Array<{ target_id: string | null }>;
  const ids = rows.map((r) => r.target_id).filter((id): id is string => Boolean(id));
  return Array.from(new Set(ids));
}

async function fetchPopularity(
  supabase: ReturnType<typeof createServiceClient>,
): Promise<Record<string, number>> {
  // Lightweight popularity: count audit_log rows per solution. A DB view would
  // be nicer but we stay inside the audit_log abstraction for Phase 1.
  const { data } = await supabase
    .from('audit_log' as never)
    .select('target_id')
    .eq('brand_id', BRAND_ID)
    .eq('action', 'solution.installed')
    .eq('target_type', 'solution')
    .limit(5000);

  const rows = (data ?? []) as Array<{ target_id: string | null }>;
  const out: Record<string, number> = {};
  for (const r of rows) {
    if (!r.target_id) continue;
    out[r.target_id] = (out[r.target_id] ?? 0) + 1;
  }
  return out;
}

function CatalogEmpty() {
  return (
    <div className="rounded-lg border border-dashed border-border bg-muted/20 p-12 text-center">
      <h2 className="text-base font-semibold">No solutions in the library yet.</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Solutions will appear here as we ship them. Subscribe to{' '}
        <a href="/dashboard/updates" className="underline underline-offset-2">
          updates
        </a>{' '}
        to hear when new ones drop.
      </p>
    </div>
  );
}

function NoReviewHint() {
  return (
    <section
      aria-labelledby="no-review-heading"
      className="rounded-lg border border-border bg-muted/20 p-5"
    >
      <h2 id="no-review-heading" className="text-sm font-semibold">
        Run a review first — we&apos;ll recommend what to install.
      </h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Point Rulepack at your repo and we&apos;ll audit your Claude Code setup. Recommendations
        from your findings will show up at the top of this page.
      </p>
      <a
        href="/review"
        className="mt-3 inline-flex h-9 items-center rounded-md border border-foreground px-3 font-mono text-xs text-foreground transition hover:bg-foreground hover:text-background"
      >
        Run free review →
      </a>
    </section>
  );
}
