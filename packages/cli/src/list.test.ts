import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { listInstalled } from './list.js';

let tmp = '';

describe('listInstalled', () => {
  beforeEach(async () => {
    tmp = await mkdtemp(join(tmpdir(), 'rulepack-list-'));
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(async () => {
    await rm(tmp, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('handles missing lockfile without throwing', async () => {
    await expect(listInstalled({ targetDir: tmp })).resolves.toBeUndefined();
    expect(console.log).toHaveBeenCalled();
  });

  it('lists installed kits', async () => {
    await writeFile(
      join(tmp, 'rulepack.lock.json'),
      JSON.stringify({
        kits: {
          'security-baseline': {
            version: '1.0.0',
            installed_at: '2026-04-24T00:00:00Z',
            files: ['.claude/rules/security.md'],
          },
        },
      }),
    );

    await listInstalled({ targetDir: tmp });
    const calls = (console.log as unknown as { mock: { calls: unknown[][] } }).mock.calls.flat().join('\n');
    expect(calls).toMatch(/security-baseline/);
    expect(calls).toMatch(/1\.0\.0/);
  });

  it('lists both kits and solutions', async () => {
    await writeFile(
      join(tmp, 'rulepack.lock.json'),
      JSON.stringify({
        kits: {
          'k1': { version: '1.0.0', installed_at: '2026-04-24', files: [] },
        },
        solutions: {
          'sec-sandbox-hook': { version: '1.0.0', installed_at: '2026-04-24', files: [] },
        },
      }),
    );

    await listInstalled({ targetDir: tmp });
    const calls = (console.log as unknown as { mock: { calls: unknown[][] } }).mock.calls.flat().join('\n');
    expect(calls).toMatch(/k1/);
    expect(calls).toMatch(/sec-sandbox-hook/);
  });
});
