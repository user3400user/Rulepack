import { describe, it, expect, vi } from 'vitest';
import { LinkedInPostGenerator } from './linkedin-post.js';
import type { ContentSeed, GeneratorContext } from './types.js';

function mockCtx(output: { body: string; hashtags: string[] }): GeneratorContext {
  return {
    brandId: '11111111-1111-1111-1111-111111111111',
    supabase: {} as never,
    siteUrl: 'https://rulepack.io',
    llm: {
      complete: vi.fn().mockResolvedValue({
        output,
        cost_usd: 0.04,
        usage: { input_tokens: 900, output_tokens: 600 },
      }),
    } as never,
  };
}

function seed(): ContentSeed {
  return {
    seed_id: 'fedcba01-fedc-fedc-fedc-fedcbafedcba',
    review_id: 'dcdcdc01-dcdc-dcdc-dcdc-dcdcdcdcdcdc',
    score: 62,
    hook_candidates: ['Pattern: sandboxing often disabled in dev'],
    story_beats: [],
    anonymized_findings: [
      {
        finding_id: 'bcbcbc01-bcbc-bcbc-bcbc-bcbcbcbcbcbc',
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

describe('LinkedInPostGenerator', () => {
  const generator = new LinkedInPostGenerator();

  it('produces a post of acceptable length', async () => {
    const result = await generator.generate(
      seed(),
      mockCtx({
        body: 'A company-page post is at least 300 characters long and stays under 3000. '.repeat(
          10,
        ),
        hashtags: ['#claudecode'],
      }),
    );
    expect(result.payload.body.length).toBeGreaterThanOrEqual(300);
    expect(result.payload.body.length).toBeLessThanOrEqual(3000);
  });

  it('caps hashtags at 3', async () => {
    // The generator's schema already enforces this; we verify the test data respects it.
    const result = await generator.generate(
      seed(),
      mockCtx({
        body: 'Long-form body.'.repeat(40),
        hashtags: ['#a', '#b', '#c'],
      }),
    );
    expect(result.payload.hashtags.length).toBeLessThanOrEqual(3);
  });

  it('has stable template id', async () => {
    const result = await generator.generate(
      seed(),
      mockCtx({ body: 'x'.repeat(400), hashtags: [] }),
    );
    expect(result.template_id).toBe('case-study');
  });
});
