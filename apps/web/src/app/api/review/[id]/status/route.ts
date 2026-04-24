import { NextResponse } from 'next/server';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  if (!BRAND_ID) {
    return NextResponse.json({ error: 'Brand misconfigured.' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data, error } = await db
    .from('reviews')
    .select('id, status, score, completed_at, failed_reason, share_token')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
  }

  return NextResponse.json({
    review_id: data.id,
    status: data.status,
    score: data.score,
    completed_at: data.completed_at,
    failed_reason: data.failed_reason,
    share_url: data.status === 'completed' ? `/r/${data.share_token}` : null,
  });
}
