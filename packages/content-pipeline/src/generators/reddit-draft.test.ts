import { describe, it, expect, vi } from 'vitest';
import { RedditDraftGenerator } from './reddit-draft.js';
import type { ContentSeed, GeneratorContext } from './types.js';

function mockCtx(output: {
  title: string;
  body: string;
  first_comment: string;
  target_subreddit: 'ClaudeAI' | 'LocalLLaMA' | 'SideProject' | 'ChatGPTCoding';
}): GeneratorContext {
  return {
    brandId: '11111111-1111-1111-1111-111111111111',
    supabase: {} as never,
    siteUrl: 'https://rulepack.io',
    llm: {
      complete: vi.fn().mockResolvedValue({
        output,
        cost_usd: 0.05,
        usage: { input_tokens: 1000, output_tokens: 800 },
      }),
    } as never,
  };
}

function seed(): ContentSeed {
  return {
    seed_id: 'ababab01-abab-abab-abab-abababababab',
    review_id: 'cdcdcd01-cdcd-cdcd-cdcd-cdcdcdcdcdcd',
    score: 45,
    hook_candidates: ['hook'],
    story_beats: [],
    anonymized_findings: [
      {
        finding_id: 'efefef01-efef-efef-efef-efefefefefef',
        check_id: 'SEC-06',
        severity: 'critical',
        title: 'sandbox disabled',
        safe_evidence_file: '.claude/settings.json',
        safe_snippet: null,
        fix_summary: 'set to false',
      },
    ],
  };
}

describe('RedditDraftGenerator', () => {
  const generator = new RedditDraftGenerator();

  it('defaults confidence to 0.6 (always manual-review)', async () => {
    const result = await generator.generate(
      seed(),
      mockCtx({
        title: 'I analyzed 10 popular Claude Code setups and here are 5 mistakes',
        body: 'Long body explaining findings in detail with concrete examples and contextual framing that is educational rather than promotional, structured with clear headers and reasonable length.'.repeat(
          3,
        ),
        first_comment: 'Link in bio — rulepack.io',
        target_subreddit: 'ClaudeAI',
      }),
    );
    expect(result.confidence_score).toBeCloseTo(0.6, 1);
  });

  it('carries cost metadata', async () => {
    const result = await generator.generate(
      seed(),
      mockCtx({
        title: 'Title that is long enough to meet minimum length requirements',
        body: 'Body content must be at least 300 chars. '.repeat(20),
        first_comment: 'Here is the link',
        target_subreddit: 'ClaudeAI',
      }),
    );
    expect(result.generator_cost_cents).toBeGreaterThan(0);
  });
});
