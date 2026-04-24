import { NextResponse } from 'next/server';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Public catalog API. Used by the CLI's `rulepack list` command and external integrations.
 * No auth — solutions are discovered publicly; only content is gated.
 */
export async function GET(request: Request) {
  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category');
  const stack = searchParams.get('stack');
  const skill = searchParams.get('skill');

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  let query = db
    .from('solutions')
    .select('id, title, category, stack_tags, skill_level, addresses_checks, current_version, is_pro_only')
    .eq('is_active', true);

  if (category) query = query.eq('category', category);
  if (skill) query = query.eq('skill_level', skill);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'query_failed' }, { status: 500 });
  }

  const filtered = stack
    ? (data ?? []).filter((s) => s.stack_tags.includes(stack) || s.stack_tags.includes('agnostic'))
    : data ?? [];

  return NextResponse.json({
    count: filtered.length,
    items: filtered,
  });
}
