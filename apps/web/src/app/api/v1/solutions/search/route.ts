import { NextResponse } from 'next/server';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Simple full-text search across solutions.
 * Used by the dashboard library filter and CLI `rulepack search`.
 *
 * Phase 1: title + category + check_id substring match.
 * Phase 2: swap to Meilisearch or Postgres FTS when solution count > 50.
 */
export async function GET(request: Request) {
  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') ?? '').trim();
  if (q.length < 2 || q.length > 64) {
    return NextResponse.json({ error: 'query_length' }, { status: 400 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('solutions')
    .select('id, title, category, stack_tags, skill_level, addresses_checks, is_pro_only')
    .eq('is_active', true);

  const needle = q.toLowerCase();
  const matches = (data ?? []).filter((s) => {
    if (s.id.toLowerCase().includes(needle)) return true;
    if (s.title.toLowerCase().includes(needle)) return true;
    if (s.category.toLowerCase().includes(needle)) return true;
    if (s.addresses_checks.some((c) => c.toLowerCase().includes(needle))) return true;
    return false;
  });

  return NextResponse.json({
    query: q,
    count: matches.length,
    items: matches.slice(0, 25),
  });
}
