import { describe, it, expect } from 'vitest';
import {
  listAllFixes,
  getFixBySlug,
  listFixesByCategory,
  relatedFixes,
  slugifyFix,
  sortFixesBySeverity,
  CATEGORY_LABELS,
  CATEGORY_DESCRIPTIONS,
  SEVERITY_META,
  type FixEntry,
  type RubricCategory,
} from './fixes-data';

describe('slugifyFix', () => {
  it('lowercases the id and produces a URL-safe title tail', () => {
    expect(slugifyFix('SEC-01', 'Shell hook is missing `set -euo pipefail`')).toMatch(
      /^sec-01-shell-hook-is-missing-set-euo-pipefail$/,
    );
  });

  it('strips quotes and backticks', () => {
    expect(slugifyFix('MEM-03', 'Memory "drift" check')).toBe('mem-03-memory-drift-check');
  });

  it('collapses runs of punctuation to single dashes', () => {
    expect(slugifyFix('RUL-01', 'Rules… without?? scope')).toBe('rul-01-rules-without-scope');
  });

  it('caps the title segment at ~60 chars', () => {
    const veryLong = 'a '.repeat(80).trim();
    const slug = slugifyFix('AP-01', veryLong);
    // id prefix `ap-01-` plus up to 60 chars of title
    expect(slug.length).toBeLessThanOrEqual(6 + 60);
  });
});

describe('listAllFixes', () => {
  it('loads the rubric and returns a non-empty list', async () => {
    const fixes = await listAllFixes();
    expect(fixes.length).toBeGreaterThan(0);
  });

  it('covers all 8 rubric categories', async () => {
    const fixes = await listAllFixes();
    const seen = new Set(fixes.map((f) => f.category));
    const expected: RubricCategory[] = [
      'security',
      'memory',
      'rules',
      'commands',
      'hooks',
      'mcp',
      'settings',
      'anti_patterns',
    ];
    for (const cat of expected) {
      expect(seen.has(cat)).toBe(true);
    }
  });

  it('every fix exposes required fields', async () => {
    const fixes = await listAllFixes();
    for (const f of fixes) {
      expect(f.id).toMatch(/^[A-Z]{2,4}-\d{2}$/);
      expect(f.slug.length).toBeGreaterThan(0);
      expect(f.title.length).toBeGreaterThan(5);
      expect(f.description.length).toBeGreaterThan(5);
      expect(['critical', 'high', 'medium', 'low', 'info']).toContain(f.severity);
      expect(['static', 'llm', 'hybrid']).toContain(f.detection);
      expect(f.evidenceRequired.length).toBeGreaterThan(0);
    }
  });

  it('slugs are unique across all fixes', async () => {
    const fixes = await listAllFixes();
    const slugs = new Set(fixes.map((f) => f.slug));
    expect(slugs.size).toBe(fixes.length);
  });

  it('check IDs are unique across all fixes', async () => {
    const fixes = await listAllFixes();
    const ids = new Set(fixes.map((f) => f.id));
    expect(ids.size).toBe(fixes.length);
  });

  it('is memoized across calls (same reference)', async () => {
    const a = await listAllFixes();
    const b = await listAllFixes();
    expect(a).toBe(b);
  });
});

describe('getFixBySlug', () => {
  it('returns null for unknown slugs', async () => {
    expect(await getFixBySlug('does-not-exist-xyz')).toBeNull();
  });

  it('resolves every published slug', async () => {
    const fixes = await listAllFixes();
    for (const f of fixes) {
      const hit = await getFixBySlug(f.slug);
      expect(hit).not.toBeNull();
      expect(hit?.id).toBe(f.id);
    }
  });
});

describe('listFixesByCategory', () => {
  it('returns only entries of that category', async () => {
    const secs = await listFixesByCategory('security');
    expect(secs.length).toBeGreaterThan(0);
    for (const s of secs) expect(s.category).toBe('security');
  });

  it('returns empty array for an unknown category', async () => {
    // Cast through unknown so the type-system doesn't catch the made-up value
    // — we want to verify runtime behaviour for a category not in the rubric.
    const result = await listFixesByCategory('not_a_real_category' as unknown as RubricCategory);
    expect(result).toEqual([]);
  });

  it('every published category has at least one fix in v0.1 rubric', async () => {
    const all = await listAllFixes();
    const expected: RubricCategory[] = [
      'security', 'memory', 'rules', 'commands', 'hooks', 'mcp', 'settings', 'anti_patterns',
    ];
    for (const cat of expected) {
      expect(all.some((f) => f.category === cat)).toBe(true);
    }
  });
});

describe('relatedFixes', () => {
  it('returns empty when slug not found', async () => {
    expect(await relatedFixes('no-such-slug')).toEqual([]);
  });

  it('returns up to `limit` items, default 4', async () => {
    const fixes = await listAllFixes();
    const first = fixes[0];
    if (!first) throw new Error('no fixes');
    const related = await relatedFixes(first.slug);
    expect(related.length).toBeLessThanOrEqual(4);
    expect(related.every((r) => r.slug !== first.slug)).toBe(true);
  });

  it('prefers same-category matches first', async () => {
    const fixes = await listAllFixes();
    // pick a fix from a populated category
    const sec = fixes.find((f) => f.category === 'security');
    if (!sec) throw new Error('no security fix');
    const related = await relatedFixes(sec.slug, 3);
    // First result should share the category
    expect(related[0]?.category).toBe('security');
  });
});

describe('sortFixesBySeverity', () => {
  it('orders critical → high → medium → low → info', () => {
    const items: Array<{ severity: FixEntry['severity']; id: string }> = [
      { severity: 'low', id: 'l' },
      { severity: 'critical', id: 'c' },
      { severity: 'medium', id: 'm' },
      { severity: 'high', id: 'h' },
      { severity: 'info', id: 'i' },
    ];
    const sorted = sortFixesBySeverity(items);
    expect(sorted.map((s) => s.id)).toEqual(['c', 'h', 'm', 'l', 'i']);
  });

  it('is pure — does not mutate input', () => {
    const input: Array<{ severity: FixEntry['severity']; id: string }> = [
      { severity: 'low', id: 'l' },
      { severity: 'high', id: 'h' },
    ];
    const copy = [...input];
    sortFixesBySeverity(input);
    expect(input).toEqual(copy);
  });
});

describe('display tables', () => {
  it('CATEGORY_LABELS has an entry for every RubricCategory', async () => {
    const fixes = await listAllFixes();
    const cats = new Set(fixes.map((f) => f.category));
    for (const cat of cats) {
      expect(CATEGORY_LABELS[cat]).toBeDefined();
      expect(CATEGORY_LABELS[cat].length).toBeGreaterThan(0);
    }
  });

  it('CATEGORY_DESCRIPTIONS has an entry for every category', async () => {
    const fixes = await listAllFixes();
    const cats = new Set(fixes.map((f) => f.category));
    for (const cat of cats) {
      expect(CATEGORY_DESCRIPTIONS[cat]).toBeDefined();
      expect(CATEGORY_DESCRIPTIONS[cat].length).toBeGreaterThan(20);
    }
  });

  it('SEVERITY_META covers all 5 severities with distinct order values', () => {
    const severities: FixEntry['severity'][] = ['critical', 'high', 'medium', 'low', 'info'];
    const orders = severities.map((s) => SEVERITY_META[s].order);
    expect(new Set(orders).size).toBe(severities.length);
    // critical should have the lowest order (sorted first)
    expect(SEVERITY_META.critical.order).toBe(0);
  });
});
