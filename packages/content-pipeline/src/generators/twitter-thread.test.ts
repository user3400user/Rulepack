import { describe, it, expect, vi } from 'vitest';
import { TwitterThreadGenerator } from './twitter-thread.js';
import type { ContentSeed, GeneratorContext } from './types.js';

const BRAND = '11111111-1111-1111-1111-111111111111';

function seed(): ContentSeed {
  return {
    seed_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    review_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    score: 34,
    hook_candidates: ['Testing hook'],
    story_beats: [],
    anonymized_findings: [
      {
        finding_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
        check_id: 'SEC-06',
        severity: 'critical',
        title: 'dangerouslyDisableSandbox is enabled',
        safe_evidence_file: '.claude/settings.json',
        safe_snippet: '"dangerouslyDisableSandbox": true',
        fix_summary: 'Set to false.',
      },
    ],
  };
}

function ctx(llmResult: { tweets: Array<{ role: string; text: string }> }): GeneratorContext {
  return {
    brandId: BRAND,
    supabase: {} as never,
    siteUrl: 'https://rulepack.io',
    llm: {
      complete: vi.fn().mockResolvedValue({
        output: llmResult,
        cost_usd: 0.02,
        usage: { input_tokens: 500, output_tokens: 200 },
      }),
    } as never,
  };
}

describe('TwitterThreadGenerator', () => {
  const generator = new TwitterThreadGenerator();

  it('produces a thread with hook + cta + finding tweets', async () => {
    const result = await generator.generate(
      seed(),
      ctx({
        tweets: [
          { role: 'hook', text: 'Your Claude setup scores 34/100.' },
          { role: 'finding', text: 'Finding 1: dangerouslyDisableSandbox is enabled.' },
          { role: 'finding', text: 'Finding 2: Missing pre-commit hook.' },
          { role: 'finding', text: 'Finding 3: Memory bloat in CLAUDE.md.' },
          { role: 'cta', text: 'Scan yours at rulepack.io.' },
        ],
      }),
    );
    expect(result.payload.tweets).toHaveLength(5);
    expect(result.confidence_score).toBeGreaterThanOrEqual(0.85);
  });

  it('lowers confidence when hook is missing', async () => {
    const result = await generator.generate(
      seed(),
      ctx({
        tweets: [
          { role: 'finding', text: 'First finding.' },
          { role: 'finding', text: 'Second finding.' },
          { role: 'finding', text: 'Third finding.' },
          { role: 'finding', text: 'Fourth finding.' },
          { role: 'cta', text: 'Scan yours at rulepack.io.' },
        ],
      }),
    );
    expect(result.confidence_score).toBeLessThan(0.7);
  });

  it('records generator cost', async () => {
    const result = await generator.generate(
      seed(),
      ctx({
        tweets: [
          { role: 'hook', text: 'h' },
          { role: 'finding', text: 'f1' },
          { role: 'finding', text: 'f2' },
          { role: 'finding', text: 'f3' },
          { role: 'cta', text: 'c' },
        ],
      }),
    );
    expect(result.generator_cost_cents).toBeGreaterThan(0);
  });
});
