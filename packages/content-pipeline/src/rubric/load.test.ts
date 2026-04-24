import { describe, it, expect } from 'vitest';
import { loadRubric, rubricToSystemPrompt, getCheckById } from './load.js';

describe('loadRubric', () => {
  it('loads and validates the rubric YAML', () => {
    const { rubric, checks } = loadRubric();
    expect(rubric.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(checks.length).toBeGreaterThanOrEqual(40);
    expect(checks.length).toBeLessThanOrEqual(60);
  });

  it('has at least one check per category', () => {
    const { checks } = loadRubric();
    const categories = new Set(checks.map((c) => c.id.split('-')[0]));
    expect(categories.has('SEC')).toBe(true);
    expect(categories.has('MEM')).toBe(true);
    expect(categories.has('RUL')).toBe(true);
    expect(categories.has('CMD')).toBe(true);
    expect(categories.has('HOK')).toBe(true);
    expect(categories.has('MCP')).toBe(true);
    expect(categories.has('SET')).toBe(true);
    expect(categories.has('AP')).toBe(true);
  });

  it('every check has required fields', () => {
    const { checks } = loadRubric();
    for (const c of checks) {
      expect(c.id).toMatch(/^[A-Z]{2,3}-\d{2}$/);
      expect(c.title.length).toBeGreaterThan(10);
      expect(c.description.length).toBeGreaterThan(10);
      expect(c.fix_summary.length).toBeGreaterThan(0);
      expect(['critical', 'high', 'medium', 'low', 'info']).toContain(c.severity);
    }
  });

  it('check IDs are unique', () => {
    const { checks } = loadRubric();
    const ids = checks.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('rubricToSystemPrompt', () => {
  it('produces a prompt containing every check', () => {
    const { rubric, checks } = loadRubric();
    const prompt = rubricToSystemPrompt(rubric);
    for (const c of checks) {
      expect(prompt).toContain(c.id);
      expect(prompt).toContain(c.title);
    }
  });

  it('prompt includes output-contract instructions', () => {
    const { rubric } = loadRubric();
    const prompt = rubricToSystemPrompt(rubric);
    expect(prompt).toMatch(/verbatim/i);
    expect(prompt).toMatch(/evidence/i);
    expect(prompt).toMatch(/JSON/);
  });
});

describe('getCheckById', () => {
  it('finds SEC-06 (settings sandbox disabled)', () => {
    const check = getCheckById('SEC-06');
    expect(check).toBeDefined();
    expect(check?.severity).toBe('critical');
  });

  it('returns undefined for unknown ids', () => {
    expect(getCheckById('ZZZ-99')).toBeUndefined();
  });
});
