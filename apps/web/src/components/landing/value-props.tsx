import Link from 'next/link';
import { Check, X, ArrowRight } from 'lucide-react';
import { type ReactNode } from 'react';
import { MotionSection, MotionChild } from './motion-section';

/**
 * Free vs Pro comparison. Two cards side-by-side on desktop, stacked on mobile.
 * Pro card gets the visual emphasis (brighter border, primary CTA).
 *
 * Server component: only the `MotionSection` / `MotionChild` leaves hydrate.
 */

interface Feature {
  label: string;
  included: boolean;
}

const FREE_FEATURES: Feature[] = [
  { label: 'Full 50-check review', included: true },
  { label: 'Score + shareable card', included: true },
  { label: 'Top 3 fixes visible', included: true },
  { label: 'Anonymous — no signup', included: true },
  { label: '5 reviews per day per IP', included: true },
  { label: 'Remaining findings unlocked', included: false },
  { label: 'Fix-code diffs', included: false },
  { label: 'Team sharing + history', included: false },
];

const PRO_FEATURES: Feature[] = [
  { label: 'Unlimited reviews', included: true },
  { label: 'All findings unlocked', included: true },
  { label: 'Fix-code diffs for every finding', included: true },
  { label: 'Team workspace + review history', included: true },
  { label: 'Weekly ecosystem updates', included: true },
  { label: 'Priority email support', included: true },
  { label: '30 days Pro free with any kit', included: true },
  { label: 'Cancel anytime', included: true },
];

export function ValueProps() {
  return (
    <RevealSection>
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        <div className="mb-14 flex flex-col gap-4">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Free vs Pro
          </span>
          <h2
            id="pricing-heading"
            className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            Free gets you started. Pro gets you every finding.
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Free */}
          <MotionChild>
            <article className="flex h-full flex-col gap-6 rounded-xl border border-border bg-background p-7">
              <header>
                <h3 className="text-xl font-semibold">Free</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Anonymous review, no credit card, no signup.
                </p>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="font-mono text-4xl font-bold tabular-nums">CHF 0</span>
                  <span className="text-sm text-muted-foreground">forever</span>
                </div>
              </header>

              <ul className="flex flex-col gap-2.5 text-sm" role="list">
                {FREE_FEATURES.map((f) => (
                  <FeatureLine key={f.label} feature={f} />
                ))}
              </ul>

              <Link
                href="/review"
                className="mt-auto inline-flex h-11 items-center justify-center rounded-md border border-border bg-transparent px-4 text-sm font-semibold text-foreground transition hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
              >
                Run free review
              </Link>
            </article>
          </MotionChild>

          {/* Pro — visually emphasized */}
          <MotionChild>
            <article className="relative flex h-full flex-col gap-6 rounded-xl border border-foreground/40 bg-background p-7 shadow-[0_0_0_1px_rgba(255,255,255,0.05),0_20px_60px_-20px_rgba(16,185,129,0.2)]">
              <div className="absolute -top-3 right-6 rounded-full bg-foreground px-3 py-1 font-mono text-[10px] uppercase tracking-wider text-background">
                Recommended
              </div>

              <header>
                <h3 className="text-xl font-semibold">Pro</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Everything Free, plus the fixes that actually ship.
                </p>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="font-mono text-4xl font-bold tabular-nums">CHF 29</span>
                  <span className="text-sm text-muted-foreground">/ month</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Annual billing available · cancel anytime
                </p>
              </header>

              <ul className="flex flex-col gap-2.5 text-sm" role="list">
                {PRO_FEATURES.map((f) => (
                  <FeatureLine key={f.label} feature={f} />
                ))}
              </ul>

              <Link
                href="/pro"
                className="group mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-md bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Join Pro waitlist
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </article>
          </MotionChild>
        </div>
      </div>
    </RevealSection>
  );
}

function FeatureLine({ feature }: { feature: Feature }) {
  return (
    <li className="flex items-start gap-2.5">
      {feature.included ? (
        <Check
          className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
          aria-hidden
        />
      ) : (
        <X className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/50" aria-hidden />
      )}
      <span className={feature.included ? '' : 'text-muted-foreground/70 line-through'}>
        {feature.label}
      </span>
    </li>
  );
}

/**
 * Thin client leaf so the parent section can SSR. See how-it-works.tsx for the
 * rationale.
 */
function RevealSection({ children }: { children: ReactNode }) {
  return (
    <MotionSection
      ariaLabelledBy="pricing-heading"
      className="border-b border-border bg-muted/10"
    >
      {children}
    </MotionSection>
  );
}
