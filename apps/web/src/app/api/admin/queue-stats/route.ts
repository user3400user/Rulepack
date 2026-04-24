import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient, createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Quick queue-health endpoint used by admin dashboard + (future) status page.
 * Auth: admin-allowlisted users.
 */
export async function GET() {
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

  if (!BRAND_ID) return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const [awaiting, generating, scheduled, oldestAwaiting] = await Promise.all([
    db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'awaiting_approval' as never),
    db.from('content_assets').select('*', { count: 'exact', head: true }).eq('status', 'generating' as never),
    db.from('publishing_jobs').select('*', { count: 'exact', head: true }).eq('status', 'scheduled'),
    db
      .from('content_assets')
      .select('created_at')
      .eq('status', 'awaiting_approval' as never)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const oldestAgeMinutes = oldestAwaiting.data?.created_at
    ? Math.round((Date.now() - new Date(oldestAwaiting.data.created_at).getTime()) / 60000)
    : null;

  return NextResponse.json({
    queues: {
      awaiting_approval: awaiting.count ?? 0,
      generating: generating.count ?? 0,
      publishing_scheduled: scheduled.count ?? 0,
    },
    oldest_awaiting_minutes: oldestAgeMinutes,
    timestamp: new Date().toISOString(),
  });
}
