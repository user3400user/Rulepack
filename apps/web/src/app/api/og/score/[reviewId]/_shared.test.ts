import { describe, it, expect } from 'vitest';
import {
  colorForScore,
  scoreLabel,
  severityColor,
  dimensionsFor,
  stableHash,
  pickTemplate,
  BRAND,
} from './_shared';

describe('colorForScore', () => {
  it('returns critical color for very low scores', () => {
    expect(colorForScore(0)).toBe(BRAND.colors.critical);
    expect(colorForScore(39)).toBe(BRAND.colors.critical);
  });

  it('transitions at the 40 / 60 / 80 boundaries', () => {
    expect(colorForScore(40)).toBe(BRAND.colors.high);
    expect(colorForScore(60)).toBe(BRAND.colors.medium);
    expect(colorForScore(80)).toBe(BRAND.colors.good);
  });

  it('caps behaviour at 100', () => {
    expect(colorForScore(100)).toBe(BRAND.colors.good);
  });
});

describe('scoreLabel', () => {
  it('describes the band in user-friendly terms', () => {
    expect(scoreLabel(10)).toMatch(/urgent/i);
    expect(scoreLabel(50)).toMatch(/fixable|mid/i);
    expect(scoreLabel(70)).toMatch(/solid|polish/i);
    expect(scoreLabel(90)).toMatch(/production/i);
  });
});

describe('severityColor', () => {
  it('maps every finding-severity label to a BRAND color', () => {
    expect(severityColor('critical')).toBe(BRAND.colors.critical);
    expect(severityColor('high')).toBe(BRAND.colors.high);
    expect(severityColor('medium')).toBe(BRAND.colors.medium);
    expect(severityColor('low')).toBe(BRAND.colors.low);
  });

  it('falls back to muted when severity is unknown', () => {
    expect(severityColor('nonsense')).toBe(BRAND.colors.muted);
  });
});

describe('dimensionsFor', () => {
  it('returns 1200x630 for social format', () => {
    expect(dimensionsFor('social')).toEqual({ width: 1200, height: 630, isStory: false });
  });

  it('returns 1080x1920 for story format', () => {
    expect(dimensionsFor('story')).toEqual({ width: 1080, height: 1920, isStory: true });
  });
});

describe('stableHash', () => {
  it('is deterministic for the same input', () => {
    expect(stableHash('abc')).toBe(stableHash('abc'));
  });

  it('produces different hashes for different inputs', () => {
    expect(stableHash('abc')).not.toBe(stableHash('abd'));
  });

  it('returns a non-negative integer', () => {
    for (const input of ['', 'x', 'a-b-c-d-e', '9f3a...']) {
      const h = stableHash(input);
      expect(Number.isInteger(h)).toBe(true);
      expect(h).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('pickTemplate', () => {
  const variants = ['score', 'finding', 'category'] as const;

  it('always returns one of the variants', () => {
    for (const id of ['abc', 'def', 'xyz-uuid', '0']) {
      expect(variants).toContain(pickTemplate(id, variants));
    }
  });

  it('is deterministic per review id', () => {
    const a = pickTemplate('review-42', variants);
    const b = pickTemplate('review-42', variants);
    expect(a).toBe(b);
  });

  it('spreads reasonably across variants for a batch of IDs', () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 300; i++) {
      const pick = pickTemplate(`id-${i}`, variants);
      counts.set(pick, (counts.get(pick) ?? 0) + 1);
    }
    // Each variant should get at least a few of the 300 tries.
    for (const v of variants) {
      expect(counts.get(v) ?? 0).toBeGreaterThan(30);
    }
  });
});
