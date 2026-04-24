/**
 * Shared score-related helpers for the review result page.
 * Kept pure / server-safe so server and client components can both import.
 */

export type ScoreTier = 'critical' | 'low' | 'medium' | 'good';

export interface ScoreMeta {
  tier: ScoreTier;
  label: string;
  subline: string;
  hex: string;
  textClass: string;
  bgClass: string;
  borderClass: string;
  chipClass: string;
}

const TIERS: Record<ScoreTier, Omit<ScoreMeta, 'tier'>> = {
  critical: {
    label: 'Needs urgent attention',
    subline: "There's meaningful risk in your setup today.",
    hex: '#dc2626',
    textClass: 'text-score-critical',
    bgClass: 'bg-score-critical/10',
    borderClass: 'border-score-critical/40',
    chipClass: 'bg-score-critical/15 text-score-critical border-score-critical/30',
  },
  low: {
    label: 'Mid-pack, fixable',
    subline: 'Not bad, not safe. Top issues are the quick wins.',
    hex: '#ea580c',
    textClass: 'text-score-low',
    bgClass: 'bg-score-low/10',
    borderClass: 'border-score-low/40',
    chipClass: 'bg-score-low/15 text-score-low border-score-low/30',
  },
  medium: {
    label: 'Solid, a few rough edges',
    subline: "You're ahead of most setups. A couple of patches and you're production-clean.",
    hex: '#ca8a04',
    textClass: 'text-score-medium',
    bgClass: 'bg-score-medium/10',
    borderClass: 'border-score-medium/40',
    chipClass: 'bg-score-medium/15 text-score-medium border-score-medium/30',
  },
  good: {
    label: 'Production-ready',
    subline: 'This is disciplined work. Small nits only.',
    hex: '#16a34a',
    textClass: 'text-score-good',
    bgClass: 'bg-score-good/10',
    borderClass: 'border-score-good/40',
    chipClass: 'bg-score-good/15 text-score-good border-score-good/30',
  },
};

export function scoreMeta(score: number): ScoreMeta {
  const tier: ScoreTier =
    score <= 40 ? 'critical' : score <= 70 ? 'low' : score < 90 ? 'medium' : 'good';
  return { tier, ...TIERS[tier] };
}

/** Top 1% humblebrag for perfect scores. */
export function isTopOnePercent(score: number): boolean {
  return score >= 95;
}

/** Render a review duration in a compact human form (e.g. "42s", "3m 08s"). */
export function formatDuration(startedAt: string | null, completedAt: string | null): string | null {
  if (!startedAt || !completedAt) return null;
  const delta = new Date(completedAt).getTime() - new Date(startedAt).getTime();
  if (!Number.isFinite(delta) || delta <= 0) return null;
  const s = Math.round(delta / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rs = s % 60;
  return `${m}m ${rs.toString().padStart(2, '0')}s`;
}

/** Short review id suffix for display: "a1b2c3d4". */
export function shortId(token: string, len = 8): string {
  return token.replace(/[^a-z0-9]/gi, '').slice(0, len);
}

/** Pre-filled share copy keyed by platform. */
export function shareCopy(score: number, topCategory: string | null): string {
  const cat = topCategory ? ` Mostly ${topCategory} issues.` : '';
  return `My Claude Code setup scored ${score}/100.${cat} Get your free review at rulepack.io`;
}
