import { NextResponse } from 'next/server';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Lightweight public brand info endpoint.
 * Used by the CLI for the welcome banner + by admin dashboards to confirm brand config.
 */
export async function GET() {
  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('brands')
    .select('slug, name, config')
    .eq('id', BRAND_ID)
    .maybeSingle();

  if (!data) {
    return NextResponse.json({ error: 'brand_not_found' }, { status: 404 });
  }

  return NextResponse.json({
    slug: data.slug,
    name: data.name,
    site_url: process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rulepack.io',
  });
}
