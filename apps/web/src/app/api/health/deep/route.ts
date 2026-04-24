import { NextResponse } from 'next/server';
import { createServiceClient } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Deep health-check. Probes every dependency we care about.
 * Protected by a shared secret to prevent public enumeration.
 */
export async function GET(request: Request) {
  const expected = process.env.HEALTH_CHECK_SECRET;
  if (expected && request.headers.get('x-health-secret') !== expected) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  const checks: Record<string, { ok: boolean; detail?: string; duration_ms: number }> = {};

  await parallel('supabase', checks, async () => {
    const supabase = createServiceClient();
    const { error } = await supabase.from('brands').select('id').limit(1);
    if (error) throw error;
  });

  await parallel('anthropic', checks, async () => {
    if (!process.env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY not set');
    const response = await fetch('https://api.anthropic.com/v1/models', {
      headers: {
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  });

  await parallel('resend', checks, async () => {
    if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY not set');
    const response = await fetch('https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  });

  await parallel('upstash', checks, async () => {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) {
      throw new Error('upstash not configured');
    }
    const response = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/ping`, {
      headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
  });

  const overallOk = Object.values(checks).every((c) => c.ok);

  return NextResponse.json(
    {
      ok: overallOk,
      checks,
      timestamp: new Date().toISOString(),
    },
    { status: overallOk ? 200 : 503 },
  );
}

async function parallel(
  name: string,
  out: Record<string, { ok: boolean; detail?: string; duration_ms: number }>,
  fn: () => Promise<void>,
) {
  const started = Date.now();
  try {
    await fn();
    out[name] = { ok: true, duration_ms: Date.now() - started };
  } catch (err) {
    out[name] = {
      ok: false,
      duration_ms: Date.now() - started,
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}
