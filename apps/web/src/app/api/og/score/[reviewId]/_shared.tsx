// Shared helpers for OG templates. Kept edge-runtime-safe (no Node built-ins).
// All exports are pure — templates import and compose.

export const BRAND = {
  name: 'rulepack',
  domain: 'rulepack.io',
  colors: {
    bg: '#0a0a0a',
    fg: '#fafafa',
    muted: '#888',
    mutedFg: '#ccc',
    border: '#333',
    accent: '#60a5fa',
    critical: '#f87171',
    high: '#fb923c',
    medium: '#facc15',
    low: '#60a5fa',
    good: '#4ade80',
  },
};

export function colorForScore(score: number): string {
  if (score < 40) return BRAND.colors.critical;
  if (score < 60) return BRAND.colors.high;
  if (score < 80) return BRAND.colors.medium;
  return BRAND.colors.good;
}

export function scoreLabel(score: number): string {
  if (score < 40) return 'Needs urgent attention';
  if (score < 60) return 'Mid-pack — fixable';
  if (score < 80) return 'Solid, minor polish';
  return 'Production-ready';
}

export function severityColor(sev: string): string {
  switch (sev) {
    case 'critical':
      return BRAND.colors.critical;
    case 'high':
      return BRAND.colors.high;
    case 'medium':
      return BRAND.colors.medium;
    case 'low':
      return BRAND.colors.low;
    default:
      return BRAND.colors.muted;
  }
}

export interface OgDimensions {
  width: number;
  height: number;
  isStory: boolean;
}

export function dimensionsFor(format: 'social' | 'story'): OgDimensions {
  const isStory = format === 'story';
  return {
    width: isStory ? 1080 : 1200,
    height: isStory ? 1920 : 630,
    isStory,
  };
}

/**
 * Deterministic cheap hash used to choose a template variant from the review id
 * when the caller asks for template=auto. Keeps every review visually stable.
 */
export function stableHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function pickTemplate(
  reviewId: string,
  variants: readonly string[],
): string {
  const h = stableHash(reviewId);
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  return variants[h % variants.length]!;
}
