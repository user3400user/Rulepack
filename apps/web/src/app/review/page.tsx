import type { Metadata } from 'next';
import Link from 'next/link';
import { ReviewForm } from '@/components/review-form';
import { JsonLd } from '@/components/json-ld';
import { pageMetadata, breadcrumbSchema, faqSchema } from '@/lib/seo';

const FAQ = [
  {
    q: 'Is my code private?',
    a: 'Yes. Uploaded code is hard-deleted after 7 days. Reviews are anonymous by default — no account needed. You can delete any review instantly from its share link.',
  },
  {
    q: 'Do you train on my code?',
    a: 'No. We never train models on user code. Anonymized finding summaries (no repo names, no identifiable snippets) may feed into rubric improvements — opt-out available.',
  },
  {
    q: 'How many checks do you run?',
    a: '50 checks across 8 categories: security, memory, rules, commands, hooks, MCP, settings, and anti-patterns. See them all at /fixes.',
  },
  {
    q: 'How long does it take?',
    a: 'About 60 seconds for the review + another 5-15s for top-3 ranking. We use a 3-pass pipeline (Haiku inventory → Sonnet rubric → Opus ranking) to balance speed and accuracy.',
  },
  {
    q: 'Top 3 fixes are free — what\'s behind the paywall?',
    a: 'The remaining findings (typically 5-9 more), their fix-code diffs, and unlimited re-reviews. A kit purchase (CHF 49 or 89) includes 30 days of Pro; after that it\'s CHF 29/mo.',
  },
];

export const metadata: Metadata = pageMetadata({
  title: 'Free Claude Code setup review — 50 checks in 60 seconds',
  description:
    'Free AI review of your .claude/ directory. 50 checks across security, memory, hooks, commands, MCP, and settings. Top 3 fixes free, rest behind Pro.',
  path: '/review',
  keywords: [
    'Claude Code review',
    'Claude Code audit',
    '.claude directory',
    'Anthropic best practices',
    'Claude Code security',
  ],
});

const HOW_IT_WORKS = [
  {
    step: 1,
    title: 'Point us at your setup',
    body: 'Paste a public GitHub URL or upload a zip of your .claude/ directory. No signup needed.',
  },
  {
    step: 2,
    title: '3-pass AI review',
    body: 'Haiku inventories your setup, Sonnet runs all 50 rubric checks, Opus ranks the top 3 with fix code.',
  },
  {
    step: 3,
    title: 'Get your score + top 3',
    body: 'Shareable result page with your score (0-100), the 3 highest-signal fixes with before/after code, and a link to unlock the rest.',
  },
];

export default function ReviewPage() {
  return (
    <>
      <JsonLd
        schema={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Free review', path: '/review' },
          ]),
          faqSchema(FAQ),
        ]}
      />

      <main className="mx-auto max-w-3xl px-6 py-16">
        <Link
          href="/"
          className="font-mono text-sm text-muted-foreground transition hover:text-foreground"
        >
          ← back
        </Link>

        <header className="mt-8">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Free review
          </p>
          <h1 className="mt-2 text-4xl font-semibold tracking-tight">
            Scan your Claude Code setup
          </h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Paste a public GitHub URL or upload a zip of your{' '}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-sm">.claude/</code>{' '}
            directory. We run 50 checks across 8 categories and return your top 3 fixes — free.
          </p>
        </header>

        <section className="mt-10" aria-labelledby="review-form-heading">
          <h2 id="review-form-heading" className="sr-only">
            Review submission form
          </h2>
          <div className="rounded-xl border border-border bg-background p-6 md:p-8">
            <ReviewForm />
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Rate-limited to 5 reviews / day / IP. Uploaded code is deleted after 7 days. See{' '}
            <Link href="/legal/privacy" className="underline hover:text-foreground">
              privacy
            </Link>{' '}
            for the full story.
          </p>
        </section>

        <section aria-labelledby="how-it-works" className="mt-16">
          <h2 id="how-it-works" className="text-xl font-semibold">
            How it works
          </h2>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {HOW_IT_WORKS.map((s) => (
              <li
                key={s.step}
                className="relative rounded-lg border border-border bg-background p-5"
              >
                <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
                  Step {s.step}
                </span>
                <h3 className="mt-2 font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="what-we-check" className="mt-16 rounded-xl border border-border bg-muted/20 p-6">
          <h2 id="what-we-check" className="text-lg font-semibold">
            What we check
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            50 checks across 8 categories. See the full rubric — every check has a detail page with
            the fix.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {['security', 'memory', 'rules', 'commands', 'hooks', 'mcp', 'settings', 'anti-patterns'].map(
              (cat) => (
                <Link
                  key={cat}
                  href={`/fixes/category/${cat.replace('-', '_')}`}
                  className="rounded border border-border bg-background px-3 py-1 text-xs font-mono transition hover:border-foreground"
                >
                  {cat}
                </Link>
              ),
            )}
          </div>
          <Link
            href="/fixes"
            className="mt-4 inline-flex items-center gap-1 font-mono text-xs text-foreground hover:underline"
          >
            See all 50 checks →
          </Link>
        </section>

        <section aria-labelledby="review-faq" className="mt-16">
          <h2 id="review-faq" className="text-xl font-semibold">
            FAQ
          </h2>
          <dl className="mt-6 space-y-2">
            {FAQ.map(({ q, a }) => (
              <details
                key={q}
                className="group rounded-lg border border-border bg-muted/20 p-4 transition hover:bg-muted/30 [&>summary::-webkit-details-marker]:hidden"
              >
                <summary className="cursor-pointer select-none text-sm font-medium">
                  <span className="mr-2 inline-block font-mono text-xs text-muted-foreground transition group-open:rotate-90">
                    ▶
                  </span>
                  {q}
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{a}</p>
              </details>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}
