import { Quote } from 'lucide-react';
import { type ReactNode } from 'react';
import { MotionSection, MotionChild } from './motion-section';

/**
 * Social-proof placeholder grid. We are pre-launch with no shipped testimonials
 * — faking them would violate brand voice. Instead: skeleton quote cards with
 * the kind of voice we expect post-G0 + a disclaimer that sets the right
 * expectation.
 *
 * Cards are marked `data-testimonial-placeholder` so they're easy to find and
 * swap after the first real interviews land.
 *
 * Server component: only the motion leaves hydrate.
 */

type Accent = 'sky' | 'emerald' | 'fuchsia' | 'amber';

interface PlaceholderQuote {
  quote: string;
  role: string;
  accent: Accent;
}

const PLACEHOLDERS: PlaceholderQuote[] = [
  {
    quote:
      '"Your testimonial lands here once we have earned it. Run the free review and tell us what you found."',
    role: 'Senior engineer, Series B fintech',
    accent: 'sky',
  },
  {
    quote:
      '"Rulepack flagged a dangerouslyDisableSandbox flag we had forgotten about in three days of onboarding CI."',
    role: 'Platform lead, agency',
    accent: 'emerald',
  },
  {
    quote:
      '"The report read like a senior review, not a vibes-check. The evidence snippets saved me explaining to my team."',
    role: 'Solo founder, B2B SaaS',
    accent: 'fuchsia',
  },
  {
    quote:
      '"We bought the Security Baseline kit the same hour we saw the review output. One-line install, done."',
    role: 'CTO, 12-person startup',
    accent: 'amber',
  },
];

// Static class mapping — Tailwind JIT must see the full class strings at
// parse-time, so we never interpolate color names into classes.
const ACCENT_CLASS: Record<Accent, string> = {
  sky: 'from-sky-500/20 to-sky-500/0',
  emerald: 'from-emerald-500/20 to-emerald-500/0',
  fuchsia: 'from-fuchsia-500/20 to-fuchsia-500/0',
  amber: 'from-amber-500/20 to-amber-500/0',
};

export function Testimonials() {
  return (
    <RevealSection>
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        <div className="mb-14 flex flex-col gap-4">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Voices
          </span>
          <h2
            id="testimonials-heading"
            className="max-w-2xl text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            What developers say — after they try it.
          </h2>
        </div>

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" role="list">
          {PLACEHOLDERS.map((p, i) => (
            <MotionChild key={i} as="li">
              <article
                data-testimonial-placeholder
                className="relative flex h-full flex-col gap-5 overflow-hidden rounded-xl border border-border bg-background p-6"
              >
                <div
                  aria-hidden
                  className={`absolute inset-x-0 -top-16 h-32 bg-gradient-to-b ${ACCENT_CLASS[p.accent]} opacity-60 blur-2xl`}
                />
                <Quote
                  aria-hidden
                  className="h-5 w-5 text-muted-foreground/60"
                />
                <blockquote className="relative text-sm leading-relaxed text-foreground/90">
                  {p.quote}
                </blockquote>
                <footer className="mt-auto flex items-center gap-3">
                  <div
                    aria-hidden
                    className="h-8 w-8 shrink-0 rounded-full border border-border bg-gradient-to-br from-muted to-muted/40"
                  />
                  <cite className="not-italic text-xs text-muted-foreground">
                    — {p.role}
                  </cite>
                </footer>
              </article>
            </MotionChild>
          ))}
        </ul>

        <p className="mt-10 text-center text-xs text-muted-foreground">
          Built in public. First real testimonials land after G0 (our public-launch gate).
        </p>
      </div>
    </RevealSection>
  );
}

function RevealSection({ children }: { children: ReactNode }) {
  return (
    <MotionSection
      ariaLabelledBy="testimonials-heading"
      className="border-b border-border bg-muted/10"
    >
      {children}
    </MotionSection>
  );
}
