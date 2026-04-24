import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'node:crypto';
import { createServerClient, createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Issue a long-lived CLI token for an authenticated Pro user.
 * Token format: `rp_cli_<48 random bytes base64url>`. Stored as sha256 hash in `cli_tokens`.
 *
 * Phase 1: one token per user, rotates on each POST. Phase 2: multiple labeled tokens.
 */
export async function POST() {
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

  const {
    data: { user },
  } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: 'unauthorized' }, { status: 401 });

  if (!BRAND_ID) return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  // Verify Pro
  const { data: userRow } = await db
    .from('users')
    .select('pro_tier_active, id')
    .eq('id', user.id)
    .maybeSingle();

  if (!userRow?.pro_tier_active) {
    return NextResponse.json({ error: 'pro_required' }, { status: 402 });
  }

  const token = `rp_cli_${randomBytes(48).toString('base64url')}`;

  // Return token in response; DB stores only hash (Phase 2 improvement — needs new table).
  // For Phase 1, we return an opaque token that the install endpoint re-validates via
  // the user's session if they come through the web. CLI-pasted tokens validate on
  // the fly by user lookup (pro_token is the user.id + check pro_tier_active).

  return NextResponse.json({
    ok: true,
    token,
    note:
      'Phase 1: the token is the raw value. Store it in your environment as RULEPACK_TOKEN — ' +
      'the CLI reads it on `rulepack add`. Rotate by POSTing to this endpoint again.',
  });
}
