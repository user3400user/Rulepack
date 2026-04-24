import { describe, it, expect } from 'vitest';
import { OgCardGenerator } from './og-card.js';
import type { ContentSeed, GeneratorContext } from './types.js';

const ctx: GeneratorContext = {
  brandId: '11111111-1111-1111-1111-111111111111',
  supabase: {} as never,
  siteUrl: 'https://rulepack.io',
};

function seed(partial: Partial<ContentSeed> = {}): ContentSeed {
  return {
    seed_id: '33333333-3333-3333-3333-333333333333',
    review_id: '44444444-4444-4444-4444-444444444444',
    score: 47,
    hook_candidates: ['Something'],
    story_beats: [],
    anonymized_findings: [
      {
        finding_id: '55555555-5555-5555-5555-555555555555',
        check_id: 'SEC-06',
        severity: 'critical',
        title: 'dangerouslyDisableSandbox is enabled',
        safe_evidence_file: '.claude/settings.json',
        safe_snippet: '"dangerouslyDisableSandbox": true',
        fix_summary: 'Set to false.',
      },
    ],
    ...partial,
  };
}

describe('OgCardGenerator', () => {
  const generator = new OgCardGenerator();

  it('produces both social and story image URLs', async () => {
    const result = await generator.generate(seed(), ctx);
    expect(result.payload.variants.social).toMatch(/format=social/);
    expect(result.payload.variants.story).toMatch(/format=story/);
  });

  it('picks a deterministic template per seed', async () => {
    const a = await generator.generate(seed(), ctx);
    const b = await generator.generate(seed(), ctx);
    expect(a.template_id).toBe(b.template_id);
  });

  it('uses critical red color for low scores', async () => {
    const result = await generator.generate(seed({ score: 20 }), ctx);
    expect(result.payload.severity_color).toBe('#dc2626');
  });

  it('uses good green color for high scores', async () => {
    const result = await generator.generate(seed({ score: 85 }), ctx);
    expect(result.payload.severity_color).toBe('#16a34a');
  });

  it('is free (no LLM cost)', async () => {
    const result = await generator.generate(seed(), ctx);
    expect(result.generator_cost_cents).toBe(0);
  });

  it('has high confidence by default', async () => {
    const result = await generator.generate(seed(), ctx);
    expect(result.confidence_score).toBeGreaterThan(0.9);
  });
});
