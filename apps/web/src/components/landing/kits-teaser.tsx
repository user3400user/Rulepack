import Link from 'next/link';
import { ShieldCheck, Rocket, ArrowUpRight } from 'lucide-react';
import { type ReactNode } from 'react';
import { MotionSection, MotionChild } from './motion-section';

/**
 * Starter-kit teaser. Two cards linking to existing kit pages. Copy is spec'd
 * but light — the kit detail pages do the heavy lifting.
 *
 * Server component: the data is static so only the motion leaves hydrate.
 */

const KITS = [
  {
    slug: 'security-baseline',
    href: '/kits/security-baseline',
    name: 'Security Baseline',
    tagline: 'Eight hardening rules, two safety hooks, three slash commands.',
    price: 49,
    Icon: ShieldCheck,
    bullets: [
      'Blocks secret leaks + dangerous commands',
      'One-line install via npx rulepack add',
      'Includes 30 days of Pro',
    ],
  },
  {
    slug: 'founders-os',
    href: '/kits/founders-os',
    name: "Founder's OS",
    tagline: 'The opinionated Claude Code setup for solo builders.',
    price: 89,
    Icon: Rocket,
    bullets: [
      'Full CLAUDE.md template + rules library',
      'Session workflow commands (/session-start, /session-end)',
      'Memory protocol + Learned Mistakes discipline',
    ],
  },
] as const;

export function KitsTeaser() {
  return (
    <RevealSection>
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        <div className="mb-14 flex flex-col gap-4">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Starter kits
          </span>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2
              id="kits-heading"
              className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Skip the research. Install a vetted setup.
            </h2>
            <p className="max-w-sm text-sm text-muted-foreground sm:text-right">
              One-time purchase · lifetime updates · 30 days Pro included with every kit.
            </p>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {KITS.map((kit) => {
            const Icon = kit.Icon;
            return (
              <MotionChild key={kit.slug}>
                <article className="group flex h-full flex-col gap-5 rounded-xl border border-border bg-background p-7 transition-all hover:-translate-y-0.5 hover:border-foreground/40">
                  <header className="flex items-start justify-between gap-4">
                    <div>
                      <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-muted/40">
                        <Icon className="h-5 w-5 text-foreground" />
                      </div>
                      <h3 className="text-xl font-semibold leading-tight">{kit.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{kit.tagline}</p>
                    </div>
                    <div className="text-right">
                      <div className="font-mono text-2xl font-bold tabular-nums">
                        CHF {kit.price}
                      </div>
                      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        one-time
                      </div>
                    </div>
                  </header>

                  <ul className="flex flex-col gap-2 text-sm" role="list">
                    {kit.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <span
                          aria-hidden
                          className="mt-[0.45rem] h-1 w-1 shrink-0 rounded-full bg-muted-foreground"
                        />
                        <span className="text-muted-foreground">{b}</span>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={kit.href}
                    className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-foreground transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    Explore the kit
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </article>
              </MotionChild>
            );
          })}
        </div>
      </div>
    </RevealSection>
  );
}

function RevealSection({ children }: { children: ReactNode }) {
  return (
    <MotionSection
      ariaLabelledBy="kits-heading"
      className="border-b border-border"
    >
      {children}
    </MotionSection>
  );
}
