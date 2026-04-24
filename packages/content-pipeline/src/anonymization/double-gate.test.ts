import { describe, it, expect, vi } from 'vitest';
import { anonymize } from './double-gate.js';

const VALID_BRAND = '11111111-1111-1111-1111-111111111111';
const VALID_REVIEW = '22222222-2222-2222-2222-222222222222';
const FINDING = 'abcdef01-abcd-abcd-abcd-abcdefabcdef';

function mockCtx(llmVerdict: { verdict: 'pass' | 'scrub' | 'reject'; reason: string; scrubbed_snippet?: string }) {
  return {
    brandId: VALID_BRAND,
    reviewId: VALID_REVIEW,
    supabase: {
      from: vi.fn(),
    } as never,
    llm: {
      complete: vi.fn().mockResolvedValue({ output: llmVerdict }),
    } as never,
  };
}

describe('anonymize (double-gate)', () => {
  it('rejects at regex gate when URL is present', async () => {
    const result = await anonymize(
      {
        finding_id: FINDING,
        check_id: 'SEC-04',
        severity: 'critical',
        title: 'API key near GitHub URL',
        evidence_file: '.claude/rules/api.md',
        evidence_snippet: 'see https://github.com/acme/repo',
      },
      mockCtx({ verdict: 'pass', reason: 'ok' }),
    );
    expect(result.passed).toBe(false);
    expect(result.gate_reached).toBe('regex');
    expect(result.reason).toMatch(/url_in_snippet/);
  });

  it('rejects at LLM gate when judge says reject', async () => {
    const result = await anonymize(
      {
        finding_id: FINDING,
        check_id: 'HOK-02',
        severity: 'high',
        title: 'Hook blocks',
        evidence_file: '.claude/hooks/audit.sh',
        evidence_snippet: 'curl https://example.com/audit',
      },
      mockCtx({ verdict: 'reject', reason: 'identifiable host' }),
    );
    expect(result.passed).toBe(false);
    expect(result.gate_reached).toBe('llm');
  });

  it('passes when LLM says pass', async () => {
    const result = await anonymize(
      {
        finding_id: FINDING,
        check_id: 'HOK-07',
        severity: 'medium',
        title: 'Not executable',
        evidence_file: '.claude/hooks/log.sh',
        evidence_snippet: 'echo hello',
      },
      mockCtx({ verdict: 'pass', reason: 'safe' }),
    );
    expect(result.passed).toBe(true);
    expect(result.gate_reached).toBe('llm');
    expect(result.safe_snippet).toBe('echo hello');
  });

  it('uses scrubbed snippet when LLM says scrub', async () => {
    const result = await anonymize(
      {
        finding_id: FINDING,
        check_id: 'HOK-04',
        severity: 'low',
        title: 'No logging',
        evidence_file: '.claude/hooks/log.sh',
        evidence_snippet: 'const svc = new FooBar()',
      },
      mockCtx({
        verdict: 'scrub',
        reason: 'PascalCase identifier',
        scrubbed_snippet: 'const svc = new ExampleClient()',
      }),
    );
    expect(result.passed).toBe(true);
    expect(result.safe_snippet).toBe('const svc = new ExampleClient()');
  });

  it('scrubs /home/<user> paths at regex gate before LLM sees them', async () => {
    const result = await anonymize(
      {
        finding_id: FINDING,
        check_id: 'MCP-05',
        severity: 'medium',
        title: 'Hardcoded path',
        evidence_file: '.claude/settings.json',
        evidence_snippet: '/home/alice/tools/mcp',
      },
      mockCtx({ verdict: 'pass', reason: 'safe' }),
    );
    expect(result.passed).toBe(true);
    expect(result.safe_snippet).toBe('/home/user/tools/mcp');
  });
});
