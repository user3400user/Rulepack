'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Package } from 'lucide-react';
import type { Finding } from '@rulepack/db';
import { cn } from '@/lib/cn';
import { trackEvent } from '@/lib/plausible';

interface KitDef {
  slug: string;
  name: string;
  tagline: string;
  priceChf: number;
  features: string[];
  /** Categories this kit addresses. */
  categories: ReadonlyArray<string>;
  accent: string;
}

const KITS: ReadonlyArray<KitDef> = [
  {
    slug: 'security-baseline',
    name: 'Security Baseline',
    tagline: 'Fix these security findings in one install.',
    priceChf: 49,
    features: [
      'Hardened settings.json + allowlist/denylist',
      'PreToolUse guard hooks for destructive commands',
      'Credential scrubber + secret-leak detector',
    ],
    categories: ['security'],
    accent: '#dc2626',
  },
  {
    slug: 'founders-os',
    name: "Founder's OS",
    tagline: 'Opinionated CLAUDE.md + rules that scale.',
    priceChf: 89,
    features: [
      'CLAUDE.md template (memory, phases, learned-mistakes)',
      '.claude/rules/ pack — backend, frontend, testing',
      'Session lifecycle commands (/session-start, /session-end)',
    ],
    categories: ['memory', 'rules', 'commands'],
    accent: '#60a5fa',
  },
] as const;

const SEVERITY_RANK: Record<Finding['severity'], number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
  info: 4,
};

interface KitRecommendationProps {
  findings: Finding[];
}

export function KitRecommendation({ findings }: KitRecommendationProps) {
  const reduce = useReducedMotion();
  const ranked = rankKits(findings);
  if (ranked.length === 0) return null;

  const [primary, ...rest] = ranked;
  if (!primary) return null;

  return (
    <motion.section
      aria-label="Recommended fix kits"
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-4"
    >
      <div className="flex items-baseline justify-between">
        <h2 className="font-mono text-sm uppercase tracking-wider text-muted-foreground">
          Fix with this kit
        </h2>
        <span className="font-mono text-[11px] text-muted-foreground">
          Drop-in, copy-pasteable, versioned
        </span>
      </div>

      <KitCard kit={primary.kit} matchedCount={primary.matches} featured />
      {rest.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Also relevant:{' '}
          {rest.map((r, i) => (
            <span key={r.kit.slug}>
              <a
                href={`/kits/${r.kit.slug}`}
                onClick={() =>
                  trackEvent('kit_page_view', {
                    props: { source: 'result_secondary', kit: r.kit.slug },
                  })
                }
                className="font-mono text-foreground underline decoration-foreground/30 underline-offset-2 transition-colors hover:decoration-foreground"
              >
                {r.kit.name}
              </a>
              {i < rest.length - 1 ? ', ' : ''}
            </span>
          ))}
        </p>
      )}
    </motion.section>
  );
}

interface KitCardProps {
  kit: KitDef;
  matchedCount: number;
  featured?: boolean;
}

function KitCard({ kit, matchedCount, featured }: KitCardProps) {
  return (
    <article
      className={cn(
        'relative overflow-hidden rounded-2xl border border-border bg-background/70 p-6 backdrop-blur',
        featured && 'shadow-[0_0_0_1px_hsl(var(--border))]',
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          background: `radial-gradient(500px circle at 90% -20%, ${kit.accent}22, transparent 55%)`,
        }}
      />

      <div className="relative grid gap-5 sm:grid-cols-[auto,1fr,auto] sm:items-start">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-border/60"
          style={{ backgroundColor: `${kit.accent}1a` }}
        >
          <Package className="h-5 w-5" style={{ color: kit.accent }} aria-hidden />
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-lg font-semibold sm:text-xl">{kit.name}</h3>
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                fixes {matchedCount} of your top 3
              </span>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{kit.tagline}</p>
          </div>
          <ul className="space-y-1.5 text-sm">
            {kit.features.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: kit.accent }}
                />
                {f}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-row items-center justify-between gap-3 sm:flex-col sm:items-end">
          <div className="text-right">
            <div className="font-mono text-xl font-bold tabular-nums">CHF {kit.priceChf}</div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              one-time
            </div>
          </div>
          <a
            href={`/kits/${kit.slug}`}
            onClick={() =>
              trackEvent('kit_page_view', {
                props: { source: 'result_primary', kit: kit.slug },
              })
            }
            className="inline-flex h-9 items-center gap-1 rounded-md bg-foreground px-3 font-mono text-xs font-semibold uppercase tracking-wider text-background transition-opacity hover:opacity-90"
          >
            View kit
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </a>
        </div>
      </div>
    </article>
  );
}

interface RankedKit {
  kit: KitDef;
  matches: number;
  severityScore: number;
}

function rankKits(findings: Finding[]): RankedKit[] {
  const ranked: RankedKit[] = [];
  for (const kit of KITS) {
    const matched = findings.filter((f) => kit.categories.includes(f.category));
    if (matched.length === 0) continue;
    // Lower severityScore = more severe, so multiply by -1 to make "larger is more relevant"
    const severityScore = matched.reduce(
      (acc, f) => acc + (5 - SEVERITY_RANK[f.severity]),
      0,
    );
    ranked.push({ kit, matches: matched.length, severityScore });
  }
  return ranked.sort(
    (a, b) => b.severityScore - a.severityScore || b.matches - a.matches,
  );
}
