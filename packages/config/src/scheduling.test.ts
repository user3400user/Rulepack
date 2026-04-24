import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  loadScheduling,
  slotToMinutes,
  nextSlotForPlatform,
  type PlatformConfig,
} from './scheduling.js';

describe('slotToMinutes', () => {
  it('parses HH:MM to minutes-since-midnight', () => {
    expect(slotToMinutes('00:00')).toBe(0);
    expect(slotToMinutes('09:30')).toBe(570);
    expect(slotToMinutes('23:59')).toBe(1439);
    expect(slotToMinutes('12:00')).toBe(720);
  });
});

describe('loadScheduling', () => {
  it('parses the real scheduling.yaml', () => {
    const s = loadScheduling();
    expect(s.timezone).toBe('America/New_York');
    expect(s.platforms['youtube_shorts']).toBeDefined();
    expect(s.platforms['blog']?.publish_immediately).toBe(true);
    expect(s.approval_sessions.slots).toHaveLength(2);
  });

  it('weekly_mix totals are consistent', () => {
    const s = loadScheduling();
    const m = s.weekly_mix;
    expect(m.video_shorts + m.twitter_threads + m.linkedin_posts + m.blog_posts).toBeGreaterThan(0);
    expect(m.meta_content_share).toBeGreaterThanOrEqual(0);
    expect(m.meta_content_share).toBeLessThanOrEqual(1);
  });
});

describe('nextSlotForPlatform', () => {
  beforeEach(() => {
    // Center the jitter at 0 so equality checks are stable.
    vi.spyOn(Math, 'random').mockReturnValue(0.5);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const withSlots = (
    overrides: Partial<PlatformConfig> = {},
  ): PlatformConfig => ({
    weekday_slots: ['10:00', '15:00', '19:00'],
    weekend_slots: ['11:00', '17:00'],
    jitter_minutes: 0,
    daily_cap: 5,
    ...overrides,
  });

  it('returns now when publish_immediately is set', () => {
    const now = new Date('2026-04-28T09:00:00Z');
    const out = nextSlotForPlatform({ ...withSlots(), publish_immediately: true }, now);
    expect(out.getTime()).toBe(now.getTime());
  });

  it('returns +4h when slot list is empty for the day', () => {
    const now = new Date('2026-04-26T09:00:00Z'); // Sunday
    const platform = withSlots({ weekend_slots: [] });
    const out = nextSlotForPlatform(platform, now);
    expect(out.getTime() - now.getTime()).toBe(4 * 60 * 60 * 1000);
  });

  it('picks the next slot later today when one exists', () => {
    const now = new Date('2026-04-28T13:00:00Z'); // Tuesday
    const out = nextSlotForPlatform(withSlots(), now);
    // Next weekday slot after 13:00 is 15:00.
    expect(out.getUTCHours()).toBe(15);
    expect(out.getUTCMinutes()).toBe(0);
    expect(out.getUTCDate()).toBe(28);
  });

  it('rolls to tomorrow when now is past every slot', () => {
    const now = new Date('2026-04-28T22:00:00Z'); // after 19:00
    const out = nextSlotForPlatform(withSlots(), now);
    expect(out.getUTCDate()).toBe(29);
    expect(out.getUTCHours()).toBe(10);
  });

  it('uses weekend_slots on Saturday', () => {
    const now = new Date('2026-04-25T08:00:00Z'); // Saturday (UTCDay=6)
    const out = nextSlotForPlatform(withSlots(), now);
    expect(out.getUTCDate()).toBe(25);
    expect(out.getUTCHours()).toBe(11);
  });

  it('uses weekend_slots on Sunday', () => {
    const now = new Date('2026-04-26T08:00:00Z'); // Sunday (UTCDay=0)
    const out = nextSlotForPlatform(withSlots(), now);
    expect(out.getUTCDate()).toBe(26);
    expect(out.getUTCHours()).toBe(11);
  });

  it('keeps jitter within +/- jitter_minutes', () => {
    vi.restoreAllMocks();
    const now = new Date('2026-04-28T13:00:00Z');
    const platform = withSlots({ jitter_minutes: 45 });
    for (let i = 0; i < 50; i++) {
      const out = nextSlotForPlatform(platform, now);
      const base = new Date('2026-04-28T15:00:00Z').getTime();
      const drift = Math.abs(out.getTime() - base);
      expect(drift).toBeLessThanOrEqual(45 * 60 * 1000);
    }
  });

  it('zero jitter returns exact scheduled time', () => {
    const now = new Date('2026-04-28T13:00:00Z');
    const out = nextSlotForPlatform(withSlots({ jitter_minutes: 0 }), now);
    expect(out.toISOString()).toBe('2026-04-28T15:00:00.000Z');
  });
});
