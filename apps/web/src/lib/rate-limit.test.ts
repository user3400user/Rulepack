import { describe, it, expect, beforeEach, vi } from 'vitest';
import { rateLimit } from './rate-limit';

describe('rateLimit (memory fallback)', () => {
  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-23T00:00:00Z'));
  });

  it('allows the first request', async () => {
    const result = await rateLimit({ key: 'test-1', limit: 3, windowSeconds: 60 });
    expect(result.success).toBe(true);
    expect(result.count).toBe(1);
    expect(result.remaining).toBe(2);
  });

  it('blocks once the limit is reached', async () => {
    for (let i = 0; i < 3; i += 1) {
      await rateLimit({ key: 'test-2', limit: 3, windowSeconds: 60 });
    }
    const result = await rateLimit({ key: 'test-2', limit: 3, windowSeconds: 60 });
    expect(result.success).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('resets after the window advances', async () => {
    for (let i = 0; i < 3; i += 1) {
      await rateLimit({ key: 'test-3', limit: 3, windowSeconds: 60 });
    }
    vi.setSystemTime(new Date('2026-04-23T00:02:00Z'));
    const result = await rateLimit({ key: 'test-3', limit: 3, windowSeconds: 60 });
    expect(result.success).toBe(true);
  });
});
