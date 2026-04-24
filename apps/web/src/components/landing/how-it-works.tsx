import { GitBranch, Zap, Unlock } from 'lucide-react';
import { type ReactNode } from 'react';
import { MotionSection, MotionChild } from './motion-section';

/**
 * Three-step "How it works" timeline. Cards on desktop, vertical on mobile.
 *
 * The outer component is a server component: the markup is fully static and
 * the only client code is the thin `MotionSection` / `MotionChild` leaf that
 * runs the scroll-reveal. Re-exporting the motion pieces as local leaves keeps
 * the `'use client'` boundary isolated to those wrappers.
 */

const STEPS = [
  {
    n: '01',
    icon: GitBranch,
    title: 'Point us at your setup',
    body:
      'Drop in a public GitHub URL or upload a zip of your .claude/ folder. No signup needed — anonymous review in one click.',
  },
  {
    n: '02',
    icon: Zap,
    title: '50 checks in ~60 seconds',
    body:
      'We run the full rubric across 8 categories — security, memory, rules, commands, hooks, MCP, settings, anti-patterns. Every finding carries evidence.',
  },
  {
    n: '03',
    icon: Unlock,
    title: 'Top 3 fixes free. Unlock the rest.',
    body:
      'See your score, share the viral card, fix the critical 3 immediately. Go Pro (CHF 29/mo) to unlock every finding + fix-code diffs.',
  },
] as const;

export function HowItWorks() {
  return (
    <RevealSection>
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        <div className="mb-14 flex flex-col gap-4">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            How it works
          </span>
          <h2
            id="how-it-works-heading"
            className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            From zero to a scored report in one minute.
          </h2>
        </div>

        <ol className="grid gap-6 md:grid-cols-3">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <MotionChild key={step.n} as="li">
                <article className="group relative flex h-full flex-col gap-4 rounded-xl border border-border bg-background p-6 transition-colors hover:border-foreground/30">
                  <div className="flex items-center justify-between">
                    <span
                      aria-hidden
                      className="font-mono text-xs font-medium tabular-nums text-muted-foreground"
                    >
                      {step.n}
                    </span>
                    <Icon className="h-5 w-5 text-muted-foreground transition-colors group-hover:text-foreground" />
                  </div>
                  <h3 className="text-lg font-semibold leading-tight">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
                </article>
              </MotionChild>
            );
          })}
        </ol>
      </div>
    </RevealSection>
  );
}

/**
 * Thin client leaf: keeps the scroll-reveal wrapper isolated so the parent
 * section can SSR. Accepts pre-rendered children from the server component.
 */
function RevealSection({ children }: { children: ReactNode }) {
  return (
    <MotionSection
      id="how-it-works"
      ariaLabelledBy="how-it-works-heading"
      className="border-b border-border bg-muted/10"
    >
      {children}
    </MotionSection>
  );
}
