import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { createServerClient, createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const RequestSchema = z.object({
  solution_id: z.string().min(1).max(128),
  source: z.enum(['dashboard', 'cli']).optional().default('dashboard'),
});

/**
 * Dashboard "Mark as installed" telemetry endpoint.
 *
 * This is intentionally separate from `/api/v1/solutions/[id]/install` which
 * returns signed download URLs for the CLI. Here we:
 *   1. Verify the caller is authenticated.
 *   2. Verify the solution exists + is active on this brand.
 *   3. Append an `solution.installed` row to `audit_log` for later analytics.
 *
 * We use audit_log rather than a dedicated `solution_installs` table so we
 * don't have to ship a new migration for a telemetry feature — the existing
 * table is append-only and already indexed on (target_type, target_id).
 *
 * Note: we write directly via the scoped raw client because `lib/audit.ts`
 * doesn't yet inject `brand_id` for the audit_log table (not in the
 * TABLES_WITH_BRAND_ID set), and audit_log's `brand_id` column is NOT NULL.
 */
export async function POST(request: Request) {
  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  const cookieStore = await cookies();
  const supabaseAuth = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: (name, value, options) => {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // noop in read-only contexts
      }
    },
  });

  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: 'unauthorized', message: 'Sign in to track installs.' },
      { status: 401 },
    );
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data: solution } = await db
    .from('solutions')
    .select('id, title, is_active')
    .eq('id', parsed.data.solution_id)
    .maybeSingle();

  if (!solution || !solution.is_active) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const installedAt = new Date().toISOString();

  try {
    await db.raw.from('audit_log' as never).insert({
      brand_id: BRAND_ID,
      actor_type: 'user',
      actor_id: user.id,
      action: 'solution.installed',
      target_type: 'solution',
      target_id: solution.id,
      metadata: {
        source: parsed.data.source,
        title: solution.title,
        installed_at: installedAt,
      },
    } as never);
  } catch (err) {
    // Don't block the user on telemetry failure — log it and still 200.
    console.error('[solutions/install] audit write failed', err);
  }

  return NextResponse.json({
    ok: true,
    solution_id: solution.id,
    installed_at: installedAt,
  });
}
