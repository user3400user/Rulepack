import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const Schema = z.object({
  answers: z.record(z.string(), z.string().max(64)),
  email: z.string().email().max(254).optional(),
  session_id: z.string().max(64).optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = Schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, details: parsed.error.flatten() }, { status: 400 });
  }

  if (!BRAND_ID) {
    console.info('[quiz:fallback]', parsed.data);
    return NextResponse.json({ ok: true, fallback: true });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { error } = await db.from('quiz_sessions').insert({
    session_id: parsed.data.session_id ?? crypto.randomUUID(),
    answers: parsed.data.answers,
    completed: true,
    email: parsed.data.email ?? null,
    completed_at: new Date().toISOString(),
  });

  if (error) {
    console.error('[quiz:error]', error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
