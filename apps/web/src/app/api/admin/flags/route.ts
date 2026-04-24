import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { createServerClient, createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const UpdateSchema = z.object({
  key: z.string().min(2).max(64).regex(/^[a-z_]+$/),
  value: z.string().max(512),
});

const ALLOWED_KEYS = new Set([
  'content_meta_enabled',
  'content_pipeline_health',
  'video_generator_enabled',
  'tiktok_publisher_enabled',
  'marketplace_enabled',
]);

/** Admin-only: flip feature flags at runtime without a redeploy. */
export async function POST(request: Request) {
  const cookieStore = await cookies();
  const auth = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: (name, value, options) => {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // noop
      }
    },
  });

  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  const allow = (process.env.ADMIN_EMAIL_ALLOWLIST ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase());
  if (!allow.includes(user.email?.toLowerCase() ?? '')) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = UpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  if (!ALLOWED_KEYS.has(parsed.data.key)) {
    return NextResponse.json({ error: 'unknown_key' }, { status: 400 });
  }

  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  await db.from('feature_flags').upsert(
    {
      key: parsed.data.key,
      value: parsed.data.value,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'brand_id,key' },
  );

  return NextResponse.json({ ok: true, key: parsed.data.key, value: parsed.data.value });
}

export async function GET() {
  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db.from('feature_flags').select('key, value, updated_at');
  return NextResponse.json({ flags: data ?? [] });
}
