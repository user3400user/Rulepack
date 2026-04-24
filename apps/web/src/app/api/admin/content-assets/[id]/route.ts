import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { createServerClient, createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const BodySchema = z.object({
  decision: z.enum(['approve', 'reject']),
  reason: z.string().max(200).optional(),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  // Admin-gated: must be authenticated, email in ADMIN_EMAIL_ALLOWLIST.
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

  const allowList = (process.env.ADMIN_EMAIL_ALLOWLIST ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase());
  if (!allowList.includes(user.email?.toLowerCase() ?? '')) {
    return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const status = parsed.data.decision === 'approve' ? 'approved' : 'rejected';

  const { error } = await db
    .from('content_assets')
    .update({ status: status as never, failed_reason: parsed.data.reason ?? null })
    .eq('id', id);

  if (error) {
    return NextResponse.json({ error: 'update_failed' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, status });
}
