import { describe, it, expect, vi, beforeEach } from 'vitest';
import { addSolution } from './add.js';

describe('addSolution', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('throws pro_required when server returns 402', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 402,
        json: vi.fn().mockResolvedValue({ error: 'pro_required' }),
      }),
    );

    await expect(
      addSolution({
        solutionId: 'sec-sandbox-hook',
        targetDir: '/tmp/nonexistent',
        dryRun: true,
      }),
    ).rejects.toThrow(/pro_required/);
  });

  it('surfaces server error messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        json: vi.fn().mockResolvedValue({ error: 'internal' }),
      }),
    );

    await expect(
      addSolution({
        solutionId: 'x',
        targetDir: '/tmp/nonexistent',
        dryRun: true,
      }),
    ).rejects.toThrow(/internal/);
  });

  it('succeeds on dry-run without touching disk', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue({
          solution_id: 'sec-sandbox-hook',
          version: '1.0.0',
          title: 'PreToolUse bash guardrail',
          files: [
            {
              path: '.claude/hooks/pre_tool_use_bash.sh',
              download_url: 'https://example.com/file',
              checksum_sha256: 'a'.repeat(64),
            },
          ],
        }),
      }),
    );

    await expect(
      addSolution({
        solutionId: 'sec-sandbox-hook',
        targetDir: '/tmp/nonexistent-dry-run',
        dryRun: true,
      }),
    ).resolves.toBeUndefined();
  });
});
