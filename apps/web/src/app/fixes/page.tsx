import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Shield,
  Brain,
  BookOpen,
  Terminal,
  Zap,
  Plug,
  Settings,
  AlertTriangle,
  ArrowRight,
} from 'lucide-react';
import {
  listAllFixes,
  CATEGORY_LABELS,
  CATEGORY_DESCRIPTIONS,
  sortFixesBySeverity,
  type RubricCategory,
} from '@/lib/fixes-data';
import { pageMetadata, breadcrumbSchema, faqSchema } from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { SiteFooter } from '@/components/site-footer';
import { FixCard } from '@/components/fixes/fix-card';

export const revalidate = 3600;

const CATEGORY_ICONS: Record<RubricCategory, typeof Shield> = {
  security: Shield,
  memory: Brain,
  rules: BookOpen,
  commands: Terminal,
  hooks: Zap,
  mcp: Plug,
  settings: Settings,
  anti_patterns: AlertTriangle,
};

const CATEGORY_ORDER: RubricCategory[] = [
  'security',
  'memory',
  'rules',
  'commands',
  'hooks',
  'mcp',
  'settings',
  'anti_patterns',
];

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: 'The 50 checks we run on your Claude Code setup',
    description:
      'Every rubric check Rulepack runs against .claude/ directories — security, memory, rules, commands, hooks, MCP, settings, anti-patterns. Concrete fixes with before/after code.',
    path: '/fixes',
    keywords: [
      'Claude Code audit',
      'Claude Code hooks',
      'MCP server config',
      '.claude rules',
      'PreToolUse hook',
      'settings.json',
      'Claude Code checklist',
    ],
  });
}

export default async function FixesIndexPage() {
  const fixes = await listAllFixes();

  const byCategory = new Map<RubricCategory, typeof fixes>();
  for (const cat of CATEGORY_ORDER) byCategory.set(cat, []);
  for (const fix of fixes) {
    const bucket = byCategory.get(fix.category);
    if (bucket) bucket.push(fix);
  }

  const total = fixes.length;
  const criticalCount = fixes.filter((f) => f.severity === 'critical').length;
  const highCount = fixes.filter((f) => f.severity === 'high').length;

  const faq = [
    {
      q: 'What counts as a "fix" in Rulepack?',
      a: 'Each fix is one item on our rubric — a specific, detectable pattern in a .claude/ directory that we believe either hurts session quality, leaks security, or accumulates tech debt. Every fix has an evidence rule (what triggers it), a severity, and a concrete before/after remediation.',
    },
    {
      q: 'How do you detect these in my setup?',
      a: 'About half are static — regex, byte counts, file presence, JSON parse checks. The rest use a constrained LLM judge pass that reads rules/commands and looks for semantic issues like contradictions or missing triggers. Hybrid checks do both: static match first, LLM re-rank to cut false positives.',
    },
    {
      q: 'Do I need to pay to see the fixes?',
      a: 'No. The rubric is public, every fix page is public, and the free review reports 3 findings with full fix text. Pro unlocks the remaining findings and includes ongoing reviews as your setup evolves.',
    },
    {
      q: 'What is the difference between a "fix" page and the free review?',
      a: 'The fix pages describe a pattern and its remediation in general. The free review reports which patterns apply to your specific .claude/ upload, with the exact file path and snippet for each instance. Same rubric, applied to your repo.',
    },
  ];

  return (
    <>
      <JsonLd
        schema={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Fixes', path: '/fixes' },
          ]),
          faqSchema(faq),
        ]}
      />
      <main className="mx-auto max-w-4xl px-6 py-16">
        <nav aria-label="Breadcrumb" className="mb-8">
          <Link href="/" className="font-mono text-sm text-muted-foreground hover:text-foreground">
            &larr; back
          </Link>
        </nav>

        <header className="space-y-4">
          <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            The {total} checks we run on your Claude Code setup
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Every Rulepack review runs this rubric against your{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-base">.claude/</code>{' '}
            directory. {criticalCount} critical, {highCount} high-severity, the rest medium or low.
            Concrete fixes with before/after code — no guesswork.
          </p>

          <div className="mt-6 rounded-lg border border-border bg-muted/30 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
                  Free review
                </div>
                <p className="mt-1 text-[15px]">
                  We check for every one of these in under 60 seconds.
                </p>
              </div>
              <Link
                href="/review"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
                data-plausible-event-name="fixes_index_cta"
              >
                Run the free review <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </header>

        {/* Category grid */}
        <section aria-labelledby="categories-heading" className="mt-16 space-y-6">
          <h2
            id="categories-heading"
            className="font-mono text-sm uppercase tracking-wider text-muted-foreground"
          >
            Browse by category
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {CATEGORY_ORDER.map((cat) => {
              const Icon = CATEGORY_ICONS[cat];
              const count = (byCategory.get(cat) ?? []).length;
              return (
                <Link
                  key={cat}
                  href={`/fixes/category/${cat}`}
                  className="group flex flex-col gap-3 rounded-lg border border-border bg-background p-5 transition-colors hover:border-foreground/40 hover:bg-muted/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Icon className="h-5 w-5 text-muted-foreground group-hover:text-foreground" aria-hidden="true" />
                      <span className="text-lg font-semibold tracking-tight group-hover:underline">
                        {CATEGORY_LABELS[cat]}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {count} check{count === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {CATEGORY_DESCRIPTIONS[cat]}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Full list, grouped */}
        <section aria-labelledby="full-list-heading" className="mt-16 space-y-10">
          <h2
            id="full-list-heading"
            className="font-mono text-sm uppercase tracking-wider text-muted-foreground"
          >
            All checks
          </h2>
          {CATEGORY_ORDER.map((cat) => {
            const list = sortFixesBySeverity(byCategory.get(cat) ?? []);
            if (list.length === 0) return null;
            const Icon = CATEGORY_ICONS[cat];
            return (
              <section key={cat} aria-labelledby={`cat-${cat}-heading`} className="space-y-4">
                <div className="flex items-center justify-between gap-3 border-b border-border pb-2">
                  <h3
                    id={`cat-${cat}-heading`}
                    className="flex items-center gap-2 text-xl font-semibold tracking-tight"
                  >
                    <Icon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                    {CATEGORY_LABELS[cat]}
                  </h3>
                  <Link
                    href={`/fixes/category/${cat}`}
                    className="font-mono text-xs text-muted-foreground hover:text-foreground"
                  >
                    see category &rarr;
                  </Link>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {list.map((fix) => (
                    <FixCard key={fix.slug} fix={fix} hideCategory />
                  ))}
                </div>
              </section>
            );
          })}
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq-heading" className="mt-16 space-y-4">
          <h2
            id="faq-heading"
            className="font-mono text-sm uppercase tracking-wider text-muted-foreground"
          >
            FAQ
          </h2>
          <div className="divide-y divide-border rounded-lg border border-border">
            {faq.map((item) => (
              <details
                key={item.q}
                className="group p-5 [&[open]>summary>svg]:rotate-90"
              >
                <summary className="flex cursor-pointer items-start justify-between gap-4 rounded text-[15px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-foreground/40">
                  <span>{item.q}</span>
                  <ArrowRight
                    className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section
          aria-label="Call to action"
          className="mt-16 rounded-lg border border-border bg-muted/30 p-6 text-center"
        >
          <h2 className="text-xl font-semibold tracking-tight">
            Find out which of these apply to your setup
          </h2>
          <p className="mt-2 text-muted-foreground">
            Upload a <code className="rounded bg-muted px-1 font-mono">.claude/</code> folder or
            paste a GitHub URL. Review runs in under 60 seconds. Top 3 fixes free.
          </p>
          <Link
            href="/review"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-md bg-foreground px-5 text-sm font-semibold text-background hover:opacity-90"
            data-plausible-event-name="fixes_index_footer_cta"
          >
            Run the free review <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
