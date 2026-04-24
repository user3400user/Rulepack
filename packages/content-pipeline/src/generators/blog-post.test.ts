import { describe, it, expect, vi } from 'vitest';
import { BlogPostGenerator } from './blog-post.js';
import type { ContentSeed, GeneratorContext } from './types.js';

const BRAND = '11111111-1111-1111-1111-111111111111';

function seed(): ContentSeed {
  return {
    seed_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
    review_id: 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee',
    score: 52,
    hook_candidates: ['Testing hook'],
    story_beats: [],
    stack_tag: 'typescript',
    anonymized_findings: [
      {
        finding_id: 'fffffff1-ffff-ffff-ffff-ffffffffffff',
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

function ctxWith(llmResult: {
  slug: string;
  title: string;
  description: string;
  mdx: string;
  tags: string[];
  related_solutions: string[];
}): GeneratorContext {
  return {
    brandId: BRAND,
    supabase: {} as never,
    siteUrl: 'https://rulepack.io',
    llm: {
      complete: vi.fn().mockResolvedValue({
        output: llmResult,
        cost_usd: 0.08,
        usage: { input_tokens: 2000, output_tokens: 1000 },
      }),
    } as never,
  };
}

describe('BlogPostGenerator', () => {
  const generator = new BlogPostGenerator();

  it('accepts well-formed MDX with frontmatter', async () => {
    const result = await generator.generate(
      seed(),
      ctxWith({
        slug: 'sandbox-disabled-case-study',
        title: 'Case Study: Why That Sandbox Flag Matters',
        description: 'Anonymized review found 5 issues. Here are three worth walking through.',
        mdx:
          '---\ntitle: Test\ndescription: Test\ndate: 2026-04-24\nauthor: Rulepack\ntags: [security]\n---\n\n## Heading\n\n```\ncode\n```\n\nBody text for testing.',
        tags: ['security', 'settings'],
        related_solutions: ['sec-sandbox-hook'],
      }),
    );
    expect(result.confidence_score).toBeGreaterThanOrEqual(0.7);
    expect(result.payload.slug).toMatch(/^[a-z0-9-]+$/);
  });

  it('lowers confidence when MDX is missing structural elements', async () => {
    const result = await generator.generate(
      seed(),
      ctxWith({
        slug: 'bare-post',
        title: 'Bare post',
        description: 'A minimal body without markers',
        mdx: 'This is just plain text with no frontmatter, no H2, no code.'.repeat(30),
        tags: ['misc'],
        related_solutions: [],
      }),
    );
    expect(result.confidence_score).toBeLessThan(0.7);
  });

  it('records cost in cents', async () => {
    const result = await generator.generate(
      seed(),
      ctxWith({
        slug: 'any-slug-here',
        title: 'Case Study',
        description: 'Short description meeting minimum length',
        mdx: '---\ntitle: T\n---\n\n## H\n\n```\nx\n```\n\nBody'.padEnd(1200, ' '),
        tags: ['security'],
        related_solutions: [],
      }),
    );
    expect(result.generator_cost_cents).toBeGreaterThanOrEqual(1);
  });
});
