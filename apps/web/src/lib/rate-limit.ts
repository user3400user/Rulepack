interface RateLimitOptions {
  key: string;
  limit: number;
  windowSeconds: number;
}

interface RateLimitResult {
  success: boolean;
  count: number;
  remaining: number;
  retryAfter: number;
}

/**
 * Sliding-window rate limiter backed by Upstash Redis.
 * Falls back to an in-memory store for local dev (NOT for production multi-instance).
 */

const memoryStore = new Map<string, { count: number; reset: number }>();

export async function rateLimit(opts: RateLimitOptions): Promise<RateLimitResult> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return memoryRateLimit(opts);
  }

  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - opts.windowSeconds;

  // Sliding-window via sorted-set: add current timestamp, evict stale, count.
  const pipe = [
    ['ZREMRANGEBYSCORE', opts.key, '0', windowStart.toString()],
    ['ZADD', opts.key, now.toString(), `${now}-${Math.random()}`],
    ['ZCARD', opts.key],
    ['EXPIRE', opts.key, opts.windowSeconds.toString()],
  ];

  const response = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(pipe),
  });

  if (!response.ok) {
    // On Redis outage, fail open (allow the request).
    return { success: true, count: 0, remaining: opts.limit, retryAfter: 0 };
  }

  const results = (await response.json()) as Array<{ result: number }>;
  const count = results[2]?.result ?? 0;
  const success = count <= opts.limit;

  return {
    success,
    count,
    remaining: Math.max(0, opts.limit - count),
    retryAfter: success ? 0 : opts.windowSeconds,
  };
}

function memoryRateLimit(opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const entry = memoryStore.get(opts.key);

  if (!entry || entry.reset < now) {
    memoryStore.set(opts.key, { count: 1, reset: now + opts.windowSeconds * 1000 });
    return { success: true, count: 1, remaining: opts.limit - 1, retryAfter: 0 };
  }

  entry.count += 1;
  const success = entry.count <= opts.limit;
  return {
    success,
    count: entry.count,
    remaining: Math.max(0, opts.limit - entry.count),
    retryAfter: success ? 0 : Math.ceil((entry.reset - now) / 1000),
  };
}
