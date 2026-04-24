import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WaitlistSchema = z.object({
  email: z.string().email().max(254).toLowerCase().trim(),
  source: z.string().max(64).optional(),
  utm_source: z.string().max(64).optional(),
  utm_medium: z.string().max(64).optional(),
  utm_campaign: z.string().max(64).optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = WaitlistSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please enter a valid email.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    // Pre-Supabase-setup fallback: log to stdout so W1 dev can still demo the form
    console.info('[waitlist:fallback]', parsed.data);
    return NextResponse.json({ ok: true, fallback: true });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null;
  const userAgent = request.headers.get('user-agent') ?? null;

  const { error } = await supabase.from('waitlist_signups').upsert(
    {
      email: parsed.data.email,
      source: parsed.data.source ?? 'landing',
      utm_source: parsed.data.utm_source ?? null,
      utm_medium: parsed.data.utm_medium ?? null,
      utm_campaign: parsed.data.utm_campaign ?? null,
      ip_hash: ip ? await hashIp(ip) : null,
      user_agent: userAgent,
    },
    { onConflict: 'email' },
  );

  if (error) {
    console.error('[waitlist:error]', error);
    return NextResponse.json({ error: 'Could not save your email. Please retry.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

/** Hash IP with SHA-256 for privacy-preserving dedupe without storing raw IPs. */
async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(ip);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
