import { NextResponse } from 'next/server';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Redirects to the Lemon Squeezy checkout for a given kit.
 * Falls back to a Stripe Payment Link if configured (Phase 0 pre-sell fallback).
 */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  const fallback = process.env.NEXT_PUBLIC_PREORDER_URL;
  if (!BRAND_ID) {
    if (fallback) return NextResponse.redirect(fallback);
    return NextResponse.json({ error: 'Brand misconfigured.' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data: kit } = await db
    .from('kits')
    .select('slug, lemon_squeezy_product_id')
    .eq('slug', slug)
    .eq('is_active', true)
    .maybeSingle();

  if (!kit) {
    if (fallback) return NextResponse.redirect(fallback);
    return NextResponse.json({ error: 'Kit not found.' }, { status: 404 });
  }

  if (!kit.lemon_squeezy_product_id) {
    if (fallback) return NextResponse.redirect(fallback);
    return NextResponse.json(
      { error: 'Kit not yet available for purchase.' },
      { status: 503 },
    );
  }

  const storeId = process.env.LEMON_SQUEEZY_STORE_ID;
  if (!storeId) {
    return NextResponse.json({ error: 'Store misconfigured.' }, { status: 500 });
  }

  const checkoutUrl = `https://${storeId}.lemonsqueezy.com/checkout/buy/${kit.lemon_squeezy_product_id}`;
  return NextResponse.redirect(checkoutUrl);
}
