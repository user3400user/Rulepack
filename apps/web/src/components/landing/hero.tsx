import Link from 'next/link';
import { ArrowRight, ShieldCheck, EyeOff, Sparkles } from 'lucide-react';
import { Suspense } from 'react';
import { WaitlistCounter } from '@/components/waitlist-counter';
import { HeroVisual } from './hero-visual';

/**
 * Above-the-fold hero. Static SSR for LCP. No framer-motion here — any motion
 * would block paint of the headline, which is the LCP candidate.
 *
 * Dual CTA: primary "Run free review" (goes to /review, the highest-intent
 * action) + secondary "See what we check" (scroll anchor to categories grid).
 */
export function LandingHero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden border-b border-border"
    >
      {/* Ambient background — subtle radial + noise */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10"
      >
        <div className="absolute left-1/2 top-0 h-[600px] w-[1200px] -translate-x-1/2 rounded-full bg-gradient-to-br from-emerald-500/10 via-background to-sky-500/10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-6xl px-6 pb-20 pt-14 sm:pt-20 lg:pb-28">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr),minmax(0,1fr)] lg:gap-16">
          <div className="flex flex-col gap-7">
            {/* Eyebrow */}
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
              </span>
              Pre-launch · July 2026
            </div>

            <h1
              id="hero-heading"
              className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.5rem]"
            >
              Find the 10 issues in your Claude Code setup{' '}
              <span className="text-muted-foreground">before your team does.</span>
            </h1>

            <p className="max-w-xl text-pretty text-lg leading-relaxed text-muted-foreground">
              Rulepack runs <strong className="text-foreground">50 checks</strong> on your{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-base text-foreground">
                .claude/
              </code>{' '}
              directory in about a minute. Security holes, stale memory, missing hooks,
              misconfigured MCP servers — we surface them with evidence. Top 3 fixes free.
            </p>

            {/* Dual CTA */}
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <Link
                href="/review"
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-md bg-foreground px-6 text-sm font-semibold text-background transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                Run free review
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="#what-we-check"
                className="inline-flex h-12 items-center justify-center rounded-md border border-border bg-transparent px-5 text-sm font-semibold text-foreground transition hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                See what we check
              </Link>
            </div>

            {/* Trust strip */}
            <ul
              aria-label="Product guarantees"
              className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-muted-foreground"
            >
              <li className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
                50-check rubric
              </li>
              <li className="inline-flex items-center gap-1.5">
                <EyeOff className="h-3.5 w-3.5" aria-hidden />
                Anonymous by default
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" aria-hidden />
                Top 3 fixes free
              </li>
            </ul>

            {/* Live social-proof counter (async RSC, hidden until 25+ signups) */}
            <div className="pt-1">
              <Suspense fallback={null}>
                <WaitlistCounter />
              </Suspense>
            </div>
          </div>

          {/* Right column: mock terminal / findings visual */}
          <HeroVisual />
        </div>
      </div>
    </section>
  );
}
