import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';
import { computeMetricsSnapshot } from '@/lib/metrics-snapshot';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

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

  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const snapshot = await computeMetricsSnapshot(BRAND_ID);
  return NextResponse.json(snapshot);
}
