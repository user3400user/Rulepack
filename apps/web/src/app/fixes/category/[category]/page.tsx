import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import {
  listAllFixes,
  listFixesByCategory,
  sortFixesBySeverity,
  CATEGORY_LABELS,
  CATEGORY_DESCRIPTIONS,
  SEVERITY_META,
  type RubricCategory,
  type FixEntry,
} from '@/lib/fixes-data';
import { pageMetadata, breadcrumbSchema, canonical } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { SiteFooter } from '@/components/site-footer';
import { FixCard } from '@/components/fixes/fix-card';

export const revalidate = 3600;

const ALL_CATEGORIES: RubricCategory[] = [
  'security',
  'memory',
  'rules',
  'commands',
  'hooks',
  'mcp',
  'settings',
  'anti_patterns',
];

interface PageProps {
  params: Promise<{ category: string }>;
}

export async function generateStaticParams(): Promise<Array<{ category: string }>> {
  return ALL_CATEGORIES.map((c) => ({ category: c }));
}

function isRubricCategory(v: string): v is RubricCategory {
  return (ALL_CATEGORIES as string[]).includes(v);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { category } = await params;
  if (!isRubricCategory(category)) {
    return { title: 'Category not found' };
  }
  const checks = await listFixesByCategory(category);
  const label = CATEGORY_LABELS[category];
  const desc = CATEGORY_DESCRIPTIONS[category];

  return pageMetadata({
    title: `${label} checks for Claude Code — ${checks.length} fixes`,
    description: `${desc} All ${checks.length} Rulepack ${label.toLowerCase()} checks with concrete fixes.`,
    path: `/fixes/category/${category}`,
    keywords: [
      `Claude Code ${label.toLowerCase()}`,
      `${label.toLowerCase()} audit`,
      '.claude directory',
      'Claude Code rubric',
    ],
  });
}

function severityBreakdown(checks: FixEntry[]): Array<{ key: FixEntry['severity']; count: number }> {
  const order: FixEntry['severity'][] = ['critical', 'high', 'medium', 'low', 'info'];
  return order
    .map((key) => ({ key, count: checks.filter((c) => c.severity === key).length }))
    .filter((b) => b.count > 0);
}

function collectionSchema(opts: {
  name: string;
  description: string;
  path: string;
  items: Array<{ title: string; slug: string }>;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: opts.name,
    description: opts.description,
    url: canonical(opts.path),
    hasPart: opts.items.map((item) => ({
      '@type': 'TechArticle',
      name: item.title,
      url: canonical(`/fixes/${item.slug}`),
    })),
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { category } = await params;
  if (!isRubricCategory(category)) notFound();

  const [checks, all] = await Promise.all([
    listFixesByCategory(category),
    listAllFixes(),
  ]);
  if (checks.length === 0) notFound();

  const sorted = sortFixesBySeverity(checks);
  const label = CATEGORY_LABELS[category];
  const description = CATEGORY_DESCRIPTIONS[category];
  const breakdown = severityBreakdown(checks);

  const relatedCategories = ALL_CATEGORIES.filter((c) => c !== category).map((c) => ({
    key: c,
    label: CATEGORY_LABELS[c],
    count: all.filter((f) => f.category === c).length,
  }));

  return (
    <>
      <JsonLd
        schema={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Fixes', path: '/fixes' },
            { name: label, path: `/fixes/category/${category}` },
          ]),
          collectionSchema({
            name: `${label} checks — Rulepack`,
            description,
            path: `/fixes/category/${category}`,
            items: sorted.map((f) => ({ title: f.title, slug: f.slug })),
          }),
        ]}
      />
      <main className="mx-auto max-w-4xl px-6 py-16">
        <nav aria-label="Breadcrumb" className="mb-8">
          <Link
            href="/fixes"
            className="font-mono text-sm text-muted-foreground hover:text-foreground"
          >
            &larr; all fixes
          </Link>
        </nav>

        <header className="space-y-4">
          <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Category
          </div>
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            {label}
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">{description}</p>

          {/* Severity breakdown */}
          <dl className="flex flex-wrap items-center gap-3 pt-2">
            <dt className="sr-only">Severity breakdown</dt>
            {breakdown.map((b) => {
              const meta = SEVERITY_META[b.key];
              return (
                <dd
                  key={b.key}
                  className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-xs ${meta.bg}`}
                >
                  <span className={`font-semibold uppercase tracking-wider ${meta.color}`}>
                    {b.count}
                  </span>
                  <span className="text-muted-foreground">{meta.label.toLowerCase()}</span>
                </dd>
              );
            })}
            <dd className="font-mono text-xs text-muted-foreground">
              &middot; {checks.length} total
            </dd>
          </dl>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_220px]">
          {/* Checks list */}
          <section aria-labelledby="checks-heading" className="space-y-4">
            <h2
              id="checks-heading"
              className="font-mono text-sm uppercase tracking-wider text-muted-foreground"
            >
              Checks in this category
            </h2>
            <div className="grid gap-3">
              {sorted.map((fix) => (
                <FixCard key={fix.slug} fix={fix} hideCategory />
              ))}
            </div>
          </section>

          {/* Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-16 lg:self-start">
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <div className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Free review
              </div>
              <p className="mt-2 text-sm">
                Run the rubric on your own{' '}
                <code className="rounded bg-muted px-1 font-mono text-xs">.claude/</code>.
              </p>
              <Link
                href="/review"
                className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-foreground px-3 text-xs font-semibold text-background hover:opacity-90"
                data-plausible-event-name={`fixes_category_cta:${category}`}
              >
                Start review <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <div>
              <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Other categories
              </h2>
              <ul className="mt-3 space-y-1.5 text-sm">
                {relatedCategories.map((c) => (
                  <li key={c.key}>
                    <Link
                      href={`/fixes/category/${c.key}`}
                      className="flex items-baseline justify-between gap-2 text-muted-foreground hover:text-foreground"
                    >
                      <span>{c.label}</span>
                      <span className="font-mono text-[11px]">{c.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

        {/* Footer CTA */}
        <section
          aria-label="Call to action"
          className="mt-16 rounded-lg border border-border bg-muted/30 p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                See which of these apply to your setup
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The free review runs all {all.length} checks, not just {label.toLowerCase()}.
              </p>
            </div>
            <Link
              href="/review"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90"
              data-plausible-event-name={`fixes_category_footer_cta:${category}`}
            >
              Run the free review <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
