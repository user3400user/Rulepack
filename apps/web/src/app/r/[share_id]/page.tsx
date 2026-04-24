import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createServiceClient, scoped, type Finding, type Review } from '@rulepack/db';

import { JsonLd } from '@/components/json-ld';
import { EmptyFindings } from '@/components/result/empty-findings';
import { FindingDiffCard } from '@/components/result/finding-diff-card';
import { KitRecommendation } from '@/components/result/kit-recommendation';
import { LockedTease } from '@/components/result/locked-tease';
import { PollingState } from '@/components/result/polling-state';
import { ScoreHero } from '@/components/result/score-hero';
import { ShareRow } from '@/components/result/share-row';
import { StickyHeader } from '@/components/result/sticky-header';
import { formatDuration, shortId } from '@/components/result/score-utils';
import { articleSchema, breadcrumbSchema, pageMetadata } from '@/lib/seo';

// Force-dynamic because this page is gated on a share_token that may have been
// deleted (7-day retention). Users reaching the page mid-delete should see 404
// immediately rather than a stale cached copy.
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rulepack.io';
// Individual review pages are personal by default — uncached in search engines
// unless this brand-level flag is explicitly flipped.
const REVIEWS_INDEXABLE =
  (process.env.NEXT_PUBLIC_REVIEWS_INDEXABLE ?? 'false').toLowerCase() === 'true';

interface PageProps {
  params: Promise<{ share_id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { share_id } = await params;
  const review = await fetchReview(share_id);
  if (!review) return { title: 'Review not found · Rulepack' };

  const score = review.score ?? 0;
  const ogImage = `${SITE_URL}/api/og/score/${share_id}`;
  return pageMetadata({
    title: `Claude Code setup score: ${score}/100 · Rulepack`,
    description:
      'Free AI-driven review of a Claude Code setup. Top 3 fixes with diff-style patches; unlock the rest.',
    path: `/r/${share_id}`,
    og: {
      image: ogImage,
      type: 'article',
      publishedTime: review.completed_at ?? review.created_at,
      modifiedTime: review.completed_at ?? review.created_at,
    },
    noindex: !REVIEWS_INDEXABLE,
  });
}

export default async function ResultPage({ params }: PageProps) {
  const { share_id } = await params;
  const review = await fetchReview(share_id);
  if (!review) notFound();

  // Not-yet-complete / failed → client-side poller and friendly states
  if (review.status === 'pending' || review.status === 'running') {
    return (
      <main className="mx-auto min-h-[60vh] max-w-3xl px-6 py-16 sm:py-24">
        <ResultChrome />
        <PollingState
          reviewId={review.id}
          initialStatus={review.status}
          shareToken={review.share_token}
        />
      </main>
    );
  }
  if (review.status === 'failed') {
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <ResultChrome />
        <h1 className="text-3xl font-semibold">Review failed</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          {review.failed_reason ?? 'Our scanner hit an unexpected error.'}
        </p>
        <a
          href="/review"
          className="mt-6 inline-flex h-10 items-center rounded-md bg-foreground px-4 font-mono text-xs font-semibold uppercase tracking-wider text-background hover:opacity-90"
        >
          Run another review
        </a>
      </main>
    );
  }

  const findings = await fetchFindings(review.id);
  const score = review.score ?? 0;
  const top3 = findings.filter((f) => f.is_top3);
  // Ensure display order: critical → high → medium → low → info
  const sortedTop3 = [...top3].sort((a, b) => SEVERITY_RANK[a.severity] - SEVERITY_RANK[b.severity]);
  const rest = findings.filter((f) => !f.is_top3);
  const topCategory = sortedTop3[0]?.category ?? null;
  const duration = formatDuration(review.started_at, review.completed_at);
  const sourceLabel = review.source_type === 'github' ? 'github' : 'zip upload';
  const sourceRef = review.source_type === 'github' ? review.source_ref : null;
  const ogPath = `/api/og/score/${share_id}`;

  const schema = [
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Reviews', path: '/review' },
      { name: `#${shortId(share_id)}`, path: `/r/${share_id}` },
    ]),
    articleSchema({
      headline: `Claude Code setup score: ${score}/100`,
      description: 'Free AI-driven review of a Claude Code setup.',
      path: `/r/${share_id}`,
      datePublished: review.completed_at ?? review.created_at,
      dateModified: review.completed_at ?? review.created_at,
      image: ogPath,
    }),
  ];

  return (
    <>
      <JsonLd schema={schema} />
      <StickyHeader score={score} />

      <main
        className="mx-auto max-w-3xl space-y-10 px-4 pb-24 pt-6 sm:space-y-14 sm:px-6 sm:pt-10"
        id="main"
      >
        <ResultChrome />

        <ScoreHero
          score={score}
          totalFindings={findings.length}
          duration={duration}
          shortId={shortId(share_id)}
          sourceLabel={sourceLabel}
          sourceRef={sourceRef}
        />

        {/* Findings */}
        {sortedTop3.length === 0 ? (
          <EmptyFindings score={score} />
        ) : (
          <section className="space-y-4" aria-labelledby="top-findings-heading">
            <div className="flex items-baseline justify-between">
              <h2
                id="top-findings-heading"
                className="font-mono text-sm uppercase tracking-wider text-muted-foreground"
              >
                Top {sortedTop3.length} {sortedTop3.length === 1 ? 'fix' : 'fixes'} · free
              </h2>
              <span className="font-mono text-[11px] text-muted-foreground">
                {findings.length} total
              </span>
            </div>
            <div className="space-y-4">
              {sortedTop3.map((f, i) => (
                <FindingDiffCard key={f.id} finding={f} index={i} />
              ))}
            </div>
          </section>
        )}

        {/* Kit recommendation, if top-3 maps to a kit */}
        {sortedTop3.length > 0 && <KitRecommendation findings={sortedTop3} />}

        {/* Locked tease */}
        {rest.length > 0 && (
          <LockedTease shareId={share_id} lockedFindings={rest} score={score} />
        )}

        {/* Share row */}
        <div id="share-row">
          <ShareRow
            shareId={share_id}
            score={score}
            topCategory={topCategory}
            ogPath={ogPath}
          />
        </div>

        {/* Footer CTAs */}
        <footer className="space-y-6 border-t border-border/60 pt-8 text-sm text-muted-foreground">
          <div className="flex flex-wrap gap-2">
            <a
              href="/review"
              className="inline-flex h-9 items-center rounded-md bg-foreground px-3 font-mono text-xs font-semibold uppercase tracking-wider text-background hover:opacity-90"
            >
              Run another review
            </a>
            <a
              href="#share-row"
              className="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 font-mono text-xs font-semibold uppercase tracking-wider hover:bg-muted"
            >
              Share your score
            </a>
            <a
              href={`/r/${share_id}/delete`}
              className="inline-flex h-9 items-center rounded-md border border-border px-3 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:text-foreground"
            >
              Delete this review
            </a>
          </div>
          <p>
            Rubric v0.1 · 50 checks across 8 categories. Reviews auto-expire after 7 days.
            Evidence snippets come from the code you uploaded and are never reused for training.
          </p>
        </footer>
      </main>
    </>
  );
}

function ResultChrome() {
  return (
    <header className="flex items-center justify-between gap-3">
      <a href="/" className="font-mono text-lg font-bold tracking-tight" aria-label="Rulepack home">
        rulepack
      </a>
      <nav className="flex items-center gap-2 text-xs text-muted-foreground">
        <a href="/rubric" className="hover:text-foreground">
          Rubric
        </a>
        <span aria-hidden>·</span>
        <a href="/pro" className="hover:text-foreground">
          Pro
        </a>
        <span aria-hidden>·</span>
        <a href="/review" className="hover:text-foreground">
          New review
        </a>
      </nav>
    </header>
  );
}

// -----------------------------------------------------------------------------
// Data access
// -----------------------------------------------------------------------------

async function fetchReview(shareId: string): Promise<Review | null> {
  if (!BRAND_ID) return null;
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('reviews')
    .select('*')
    .eq('share_token', shareId)
    .maybeSingle();

  return data ?? null;
}

async function fetchFindings(reviewId: string): Promise<Finding[]> {
  if (!BRAND_ID) return [];
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('findings')
    .select('*')
    .eq('review_id', reviewId)
    .order('is_top3', { ascending: false })
    .order('severity', { ascending: true })
    .order('created_at', { ascending: true });

  return data ?? [];
}

const SEVERITY_RANK: Record<Finding['severity'], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};
