import type { Metadata } from 'next';
import Link from 'next/link';
import { WaitlistForm } from '@/components/waitlist-form';
import { JsonLd } from '@/components/json-ld';
import {
  pageMetadata,
  breadcrumbSchema,
  faqSchema,
  productSchema,
} from '@/lib/seo';

const FAQ = [
  {
    q: 'Does buying a kit include Pro?',
    a: 'Yes — every kit purchase (CHF 49 or CHF 89) includes 30 days of Pro, activated automatically. No extra step.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Anytime, in one click from the billing page. Access continues until the end of the current period. We do not use dark patterns, retention discounts, or cancel-by-phone nonsense.',
  },
  {
    q: 'What happens if I downgrade to Free?',
    a: 'Your existing reviews stay accessible, but previously-unlocked findings lock back up. Any installed kits keep working — kits are yours forever.',
  },
  {
    q: 'Refund policy?',
    a: 'We don\'t refund partial months. If you\'re coming back soon, pause the subscription instead — pauses are free up to 90 days.',
  },
  {
    q: 'Is there a team plan?',
    a: 'Not at launch. Each Pro seat is CHF 29/mo. Team / 3-seat / 10-seat bundles are on the roadmap for Phase 2 (post-G2). Reach out if you need 5+ seats before then — we\'ll work something out.',
  },
  {
    q: 'What\'s in the weekly update?',
    a: 'Three things: new solutions added to the library, Anthropic changelog highlights that affect your .claude/, and 1-2 community patterns we vetted. Usually a 3-minute read.',
  },
  {
    q: 'Do you train on my code?',
    a: 'No. We never train models on user code. Anonymized review-finding summaries may feed into rubric improvements — you can opt out in settings.',
  },
];

const FREE_FEATURES = [
  'Run a review (top 3 fixes free)',
  'Shareable result page with OG image',
  'Save up to 3 reviews in history',
  '5 reviews / day / IP (anonymous)',
  'Access to all free /fixes pages',
];

const PRO_FEATURES = [
  'Unlimited re-reviews',
  'All findings unlocked with full fix diffs',
  'Solution library (40+ fix-packs at launch → 80 by month 6)',
  'Weekly update newsletter',
  'Priority email support (< 24h)',
  'Review-history search + tagging',
  'Team-share links for review reports',
  '30-day Pro on every kit purchase',
];

export const metadata: Metadata = pageMetadata({
  title: 'Rulepack Pro — Unlimited reviews, full fixes, updating library',
  description:
    'CHF 29/mo. Unlimited reviews with complete fix diffs. Access to a growing solution library and weekly rubric updates. 30 days of Pro included with every kit.',
  path: '/pro',
  keywords: ['Rulepack Pro', 'Claude Code subscription', 'Claude Code tools', 'developer productivity'],
});

export default function ProPage() {
  return (
    <>
      <JsonLd
        schema={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Pro', path: '/pro' },
          ]),
          faqSchema(FAQ),
          productSchema({
            name: 'Rulepack Pro',
            description:
              'Subscription for unlimited Claude Code reviews with full fix diffs, access to the solution library, and weekly rubric updates.',
            path: '/pro',
            priceChf: 29,
            sku: 'rulepack-pro-monthly',
          }),
        ]}
      />

      <main className="mx-auto max-w-4xl px-6 py-16">
        <Link
          href="/"
          className="font-mono text-sm text-muted-foreground transition hover:text-foreground"
        >
          ← back
        </Link>

        <header className="mt-8 grid gap-4">
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Rulepack Pro
          </p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Unlimited Claude Code reviews.
            <br />
            <span className="text-muted-foreground">Full fixes. Growing library.</span>
          </h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Ship the fixes you find. Then find more. Pro gives you the whole toolkit plus a weekly
            note on what&apos;s new in the Claude Code ecosystem.
          </p>
        </header>

        {/* Pricing toggle */}
        <section aria-labelledby="pricing" className="mt-12">
          <h2 id="pricing" className="sr-only">
            Pricing
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            <PlanCard
              tone="free"
              name="Free"
              price="CHF 0"
              cadence="forever"
              blurb="Top 3 fixes per review, always free. No account required."
              features={FREE_FEATURES}
              cta={{ label: 'Run free review', href: '/review' }}
            />
            <PlanCard
              tone="pro"
              name="Pro"
              price="CHF 29"
              cadence="per month"
              blurb="Unlock everything. Keep shipping."
              features={PRO_FEATURES}
              cta={{ label: 'Join Pro waitlist', href: '#waitlist' }}
              highlight
            />
          </div>
        </section>

        {/* Early-access + scarcity */}
        <section
          id="waitlist"
          aria-labelledby="early-access"
          className="mt-16 rounded-2xl border border-foreground/50 bg-muted/20 p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="max-w-lg">
              <h2
                id="early-access"
                className="font-mono text-xs uppercase tracking-widest text-muted-foreground"
              >
                Early access
              </h2>
              <p className="mt-2 text-2xl font-semibold">
                First 100 subscribers get 50% off Pro for 3 months.
              </p>
              <p className="mt-3 text-sm text-muted-foreground">
                Pro launches in July 2026. The waitlist discount auto-applies on your first Pro
                order. No coupon codes, no dark patterns, one launch email then nothing.
              </p>
            </div>
            <EarlyCounter />
          </div>

          <div className="mt-8">
            <WaitlistForm source="pro-page" />
          </div>
        </section>

        {/* Feature depth */}
        <section aria-labelledby="what-you-get" className="mt-16">
          <h2 id="what-you-get" className="text-2xl font-semibold">
            What you actually get
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Perk title="Unlimited re-reviews">
              Every review returns all findings with full fix diffs. Re-run as often as your{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">.claude/</code>{' '}
              changes — no quota, no throttle.
            </Perk>
            <Perk title="Solution library">
              40+ curated fix-packs at launch, 80 by month 6. One command:{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                npx rulepack add &lt;slug&gt;
              </code>
              . Each pack is versioned and signed.
            </Perk>
            <Perk title="Weekly update newsletter">
              Every Sunday: 3 min read. What shipped in the rubric, what changed in Claude Code, and
              1-2 vetted community patterns.
            </Perk>
            <Perk title="Team-share links">
              Send a review to a teammate or stakeholder without giving them a Pro seat. Read-only,
              expiring links, revocable anytime.
            </Perk>
            <Perk title="Priority email support">
              Under 24h response during working days. No bots. You get answers from someone who has
              shipped Claude Code to prod.
            </Perk>
            <Perk title="Review history + tagging">
              Tag reviews by project, date, or branch. Diff them over time — watch your score
              climb as fixes land.
            </Perk>
          </div>
        </section>

        {/* Testimonial placeholder */}
        <section aria-labelledby="what-users-say" className="mt-16">
          <h2 id="what-users-say" className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            What users say
          </h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Built in public. First testimonials land after G0 (post-launch). In the meantime, this
            section is honest skeleton — no fake quotes.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                data-testimonial-placeholder
                className="rounded-lg border border-dashed border-border/80 bg-muted/10 p-5 text-sm text-muted-foreground"
              >
                <p className="italic">
                  &ldquo;Reserved for an honest quote from a Pro subscriber.&rdquo;
                </p>
                <p className="mt-4 text-xs">— Senior engineer, post-launch</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section aria-labelledby="faq" className="mt-16">
          <h2 id="faq" className="text-2xl font-semibold">
            FAQ
          </h2>
          <dl className="mt-6 space-y-2">
            {FAQ.map(({ q, a }) => (
              <details
                key={q}
                className="group rounded-lg border border-border bg-muted/20 p-4 transition hover:bg-muted/30 [&>summary::-webkit-details-marker]:hidden"
              >
                <summary className="cursor-pointer select-none list-none items-start text-sm font-medium">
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

        <section className="mt-16 rounded-lg border border-border bg-muted/20 p-6 text-center">
          <h2 className="text-lg font-semibold">Not sure yet?</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Run the free review first. Every review stays free forever — Pro unlocks the rest.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <a
              href="/review"
              className="inline-flex h-10 items-center rounded-md bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-90"
            >
              Run free review
            </a>
            <a
              href="/quiz"
              className="inline-flex h-10 items-center rounded-md border border-border bg-background px-5 text-sm transition hover:border-foreground"
            >
              Take the quiz first
            </a>
          </div>
        </section>
      </main>
    </>
  );
}

function PlanCard({
  tone,
  name,
  price,
  cadence,
  blurb,
  features,
  cta,
  highlight = false,
}: {
  tone: 'free' | 'pro';
  name: string;
  price: string;
  cadence: string;
  blurb: string;
  features: string[];
  cta: { label: string; href: string };
  highlight?: boolean;
}) {
  return (
    <div
      className={`relative flex h-full flex-col rounded-2xl border p-6 ${
        highlight
          ? 'border-foreground bg-muted/30 shadow-lg shadow-black/10'
          : 'border-border bg-background'
      }`}
    >
      {highlight ? (
        <span className="absolute -top-3 left-6 rounded-full bg-foreground px-3 py-0.5 font-mono text-[10px] uppercase tracking-widest text-background">
          Recommended
        </span>
      ) : null}
      <h3 className="text-xl font-semibold">{name}</h3>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-4xl font-bold tracking-tight">{price}</span>
        <span className="text-sm text-muted-foreground">/ {cadence}</span>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{blurb}</p>

      <ul className="mt-6 flex-1 space-y-2">
        {features.map((f) => (
          <li key={f} className="flex gap-2 text-sm">
            <span
              aria-hidden
              className={`mt-[2px] flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                tone === 'pro' ? 'bg-foreground text-background' : 'border border-border'
              }`}
            >
              {tone === 'pro' ? '✓' : '·'}
            </span>
            <span className={tone === 'free' ? 'text-muted-foreground' : ''}>{f}</span>
          </li>
        ))}
      </ul>

      <a
        href={cta.href}
        className={`mt-8 inline-flex h-11 items-center justify-center rounded-md px-5 text-sm font-semibold transition ${
          highlight
            ? 'bg-foreground text-background hover:opacity-90'
            : 'border border-border bg-background hover:border-foreground'
        }`}
      >
        {cta.label}
      </a>
    </div>
  );
}

function Perk({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="rounded-lg border border-border bg-background p-5">
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</p>
    </article>
  );
}

function EarlyCounter() {
  // Placeholder for a live subscriber-count; reads from Supabase via WaitlistCounter elsewhere.
  // Hand-tuned for Pro page: shows "N / 100" progress ring.
  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-background/60 px-4 py-3">
      <div
        aria-hidden
        className="relative grid h-12 w-12 place-items-center"
      >
        <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90" role="presentation">
          <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="3" />
          <circle
            cx="18"
            cy="18"
            r="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeDasharray="94.25"
            strokeDashoffset="47.12"
            strokeLinecap="round"
          />
        </svg>
        <span className="absolute text-[10px] font-mono">~50%</span>
      </div>
      <div>
        <p className="text-sm font-medium">First 100 seats</p>
        <p className="text-xs text-muted-foreground">Live count updates on launch</p>
      </div>
    </div>
  );
}
