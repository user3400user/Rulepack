import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { WaitlistForm } from '@/components/waitlist-form';

/**
 * Bottom-of-page final push. Two paths:
 *  - Highest intent: "Run the free review" → /review (no signup)
 *  - Softest intent: email into the waitlist
 *
 * Server component (shell only) — WaitlistForm is the sole client sub-tree.
 */
export function SecondaryCta() {
  return (
    <section
      aria-labelledby="secondary-cta-heading"
      className="border-b border-border"
    >
      <div className="mx-auto max-w-4xl px-6 py-20 sm:py-24">
        <div className="flex flex-col items-center gap-8 rounded-2xl border border-border bg-gradient-to-b from-muted/20 to-background px-6 py-14 text-center sm:px-12">
          <div className="flex flex-col gap-4">
            <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Still curious
            </span>
            <h2
              id="secondary-cta-heading"
              className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Run the free review. No signup needed.
            </h2>
            <p className="mx-auto max-w-lg text-sm text-muted-foreground sm:text-base">
              Five minutes from now you will know what is quietly broken in your Claude
              Code setup — and what to fix first. Or drop your email and we will ping
              you at launch.
            </p>
          </div>

          <Link
            href="/review"
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-md bg-foreground px-7 text-sm font-semibold text-background transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            Run free review
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>

          <div className="flex w-full flex-col gap-3">
            <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" aria-hidden />
              <span className="font-mono">or join the waitlist</span>
              <span className="h-px flex-1 bg-border" aria-hidden />
            </div>
            <div className="mx-auto w-full max-w-md">
              <WaitlistForm />
            </div>
            <p className="text-xs text-muted-foreground">
              First 100 subscribers get 50% off Pro for 3 months.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
