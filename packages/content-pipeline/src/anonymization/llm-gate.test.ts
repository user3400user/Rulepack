import { describe, it, expect, vi } from 'vitest';
import { llmJudge } from './llm-gate.js';

const BRAND = '11111111-1111-1111-1111-111111111111';
const REVIEW = '22222222-2222-2222-2222-222222222222';

function mockLLM(verdict: { verdict: 'pass' | 'scrub' | 'reject'; reason: string; scrubbed_snippet?: string }) {
  return {
    complete: vi.fn().mockResolvedValue({ output: verdict }),
  } as never;
}

describe('llmJudge', () => {
  it('returns pass verdict for safe snippet', async () => {
    const result = await llmJudge(
      {
        check_id: 'SEC-06',
        severity: 'critical',
        title: 'sandbox disabled',
        snippet: '"dangerouslyDisableSandbox": true',
        evidence_file: '.claude/settings.json',
      },
      {
        brandId: BRAND,
        reviewId: REVIEW,
        supabase: {} as never,
        llm: mockLLM({ verdict: 'pass', reason: 'settings flag — not identifiable' }),
      },
    );
    expect(result.verdict).toBe('pass');
  });

  it('returns scrub verdict with replacement', async () => {
    const result = await llmJudge(
      {
        check_id: 'RUL-01',
        severity: 'medium',
        title: 'too long',
        snippet: 'const svc = new AcmeCorp.PaymentsClient()',
        evidence_file: '.claude/rules/long.md',
      },
      {
        brandId: BRAND,
        reviewId: REVIEW,
        supabase: {} as never,
        llm: mockLLM({
          verdict: 'scrub',
          reason: 'replaced company name',
          scrubbed_snippet: 'const svc = new ExampleClient()',
        }),
      },
    );
    expect(result.verdict).toBe('scrub');
    expect(result.scrubbed_snippet).toBe('const svc = new ExampleClient()');
  });

  it('returns reject verdict when identifiable', async () => {
    const result = await llmJudge(
      {
        check_id: 'SEC-04',
        severity: 'critical',
        title: 'secret leak',
        snippet: 'contact bob@acme.com for the key',
        evidence_file: '.claude/rules/api.md',
      },
      {
        brandId: BRAND,
        reviewId: REVIEW,
        supabase: {} as never,
        llm: mockLLM({ verdict: 'reject', reason: 'contains email + company reference' }),
      },
    );
    expect(result.verdict).toBe('reject');
  });
});
