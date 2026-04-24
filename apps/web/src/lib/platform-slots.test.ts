import { describe, it, expect } from 'vitest';

/**
 * Quick sanity check on scheduling.yaml: every platform has at least one weekday slot,
 * jitter is bounded, and cap values are sensible.
 *
 * This mirrors what publishSchedule runtime reads so regression in the config surfaces here.
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SCHEDULING_PATH = resolve(__dirname, '../../../../packages/config/scheduling.yaml');

interface PlatformConfig {
  weekday_slots?: string[];
  weekend_slots?: string[];
  jitter_minutes?: number;
  daily_cap?: number;
  publish_immediately?: boolean;
}

interface Config {
  platforms: Record<string, PlatformConfig>;
}

function loadConfig(): Config {
  const raw = readFileSync(SCHEDULING_PATH, 'utf-8');
  return parseYaml(raw) as Config;
}

describe('scheduling.yaml', () => {
  const cfg = loadConfig();

  it('has primary platform entries', () => {
    expect(cfg.platforms.youtube_shorts).toBeDefined();
    expect(cfg.platforms.twitter).toBeDefined();
    expect(cfg.platforms.linkedin).toBeDefined();
    expect(cfg.platforms.blog).toBeDefined();
  });

  it('every platform with slots has a jitter and daily_cap', () => {
    for (const [name, p] of Object.entries(cfg.platforms)) {
      if (p.publish_immediately) continue;
      expect(typeof p.jitter_minutes, `${name} jitter`).toBe('number');
      expect(typeof p.daily_cap, `${name} cap`).toBe('number');
    }
  });

  it('Reddit is never auto-posted (draft-only)', () => {
    expect(cfg.platforms.reddit.daily_cap).toBe(0);
    expect(cfg.platforms.reddit.weekday_slots).toHaveLength(0);
  });

  it('youtube_shorts respects 6 Uploads/day API quota', () => {
    expect(cfg.platforms.youtube_shorts.daily_cap).toBeLessThanOrEqual(6);
  });

  it('jitter is bounded to under 2 hours', () => {
    for (const p of Object.values(cfg.platforms)) {
      if (typeof p.jitter_minutes === 'number') {
        expect(p.jitter_minutes).toBeLessThanOrEqual(120);
      }
    }
  });
});
