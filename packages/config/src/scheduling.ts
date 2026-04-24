import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { z } from 'zod';

const __dirname = dirname(fileURLToPath(import.meta.url));

const PlatformSchema = z.object({
  weekday_slots: z.array(z.string().regex(/^\d{2}:\d{2}$/)).default([]),
  weekend_slots: z.array(z.string().regex(/^\d{2}:\d{2}$/)).default([]),
  jitter_minutes: z.number().int().nonnegative().default(0),
  daily_cap: z.number().int().nonnegative().default(0),
  publish_immediately: z.boolean().optional(),
});

const SchedulingSchema = z.object({
  version: z.string(),
  timezone: z.string(),
  platforms: z.record(z.string(), PlatformSchema),
  weekly_mix: z.object({
    total_unique_assets: z.number().int().positive(),
    video_shorts: z.number().int().nonnegative(),
    twitter_threads: z.number().int().nonnegative(),
    linkedin_posts: z.number().int().nonnegative(),
    blog_posts: z.number().int().nonnegative(),
    og_cards: z.number().int().nonnegative(),
    meta_content_share: z.number().min(0).max(1),
  }),
  approval_sessions: z.object({
    slots: z.array(
      z.object({
        day: z.string(),
        time: z.string(),
        duration_minutes: z.number().int().positive(),
      }),
    ),
    max_items_per_session: z.number().int().positive(),
    skip_if_queue_below: z.number().int().nonnegative(),
  }),
});

export type Scheduling = z.infer<typeof SchedulingSchema>;
export type PlatformConfig = z.infer<typeof PlatformSchema>;

let cached: Scheduling | null = null;

export function loadScheduling(path?: string): Scheduling {
  if (cached && !path) return cached;
  const resolved = path ?? resolve(__dirname, '../../config/scheduling.yaml');
  const raw = readFileSync(resolved, 'utf-8');
  const parsed = SchedulingSchema.parse(parseYaml(raw));
  if (!path) cached = parsed;
  return parsed;
}

/** Parse an "HH:MM" slot into minutes-since-midnight. */
export function slotToMinutes(slot: string): number {
  const [h, m] = slot.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Compute the next datetime a platform should publish, with jitter. */
export function nextSlotForPlatform(
  platform: PlatformConfig,
  now: Date = new Date(),
): Date {
  if (platform.publish_immediately) return now;

  const isWeekend = now.getUTCDay() === 0 || now.getUTCDay() === 6;
  const slots = isWeekend ? platform.weekend_slots : platform.weekday_slots;
  if (!slots || slots.length === 0) return new Date(now.getTime() + 4 * 60 * 60 * 1000);

  const nowMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const sortedMinutes = slots
    .map(slotToMinutes)
    .sort((a, b) => a - b);

  const nextToday = sortedMinutes.find((m) => m > nowMinutes);
  const targetMinutes = nextToday ?? sortedMinutes[0]!;

  const base = new Date(now);
  base.setUTCHours(Math.floor(targetMinutes / 60), targetMinutes % 60, 0, 0);
  if (nextToday === undefined) {
    base.setUTCDate(base.getUTCDate() + 1);
  }

  const jitterMs = Math.floor((Math.random() - 0.5) * platform.jitter_minutes * 2 * 60 * 1000);
  return new Date(base.getTime() + jitterMs);
}
