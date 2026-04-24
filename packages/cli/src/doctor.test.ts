import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runDoctor } from './doctor.js';

let tmp = '';

describe('runDoctor', () => {
  beforeEach(async () => {
    tmp = await mkdtemp(join(tmpdir(), 'rulepack-doctor-'));
  });

  afterEach(async () => {
    await rm(tmp, { recursive: true, force: true });
  });

  it('returns 0 when no lockfile exists', async () => {
    const result = await runDoctor({ targetDir: tmp });
    expect(result).toBe(0);
  });

  it('counts missing files as issues', async () => {
    await writeFile(
      join(tmp, 'rulepack.lock.json'),
      JSON.stringify({
        kits: {
          'security-baseline': {
            version: '1.0.0',
            installed_at: new Date().toISOString(),
            files: ['.claude/rules/security.md', '.claude/hooks/missing.sh'],
          },
        },
      }),
    );

    const result = await runDoctor({ targetDir: tmp });
    expect(result).toBeGreaterThan(0);
  });

  it('flags invalid settings.json', async () => {
    await mkdir(join(tmp, '.claude'), { recursive: true });
    await writeFile(join(tmp, '.claude', 'settings.json'), '{ invalid json }');
    await writeFile(
      join(tmp, 'rulepack.lock.json'),
      JSON.stringify({
        kits: {
          'x': {
            version: '1.0.0',
            installed_at: new Date().toISOString(),
            files: ['.claude/settings.json'],
          },
        },
      }),
    );

    const result = await runDoctor({ targetDir: tmp });
    expect(result).toBeGreaterThan(0);
  });

  it('returns 0 when lockfile references existing valid files', async () => {
    await mkdir(join(tmp, '.claude'), { recursive: true });
    await writeFile(join(tmp, '.claude', 'settings.json'), '{"hooks": {}}');
    await writeFile(
      join(tmp, 'rulepack.lock.json'),
      JSON.stringify({
        kits: {
          'x': {
            version: '1.0.0',
            installed_at: new Date().toISOString(),
            files: ['.claude/settings.json'],
          },
        },
      }),
    );

    const result = await runDoctor({ targetDir: tmp });
    expect(result).toBe(0);
  });
});
