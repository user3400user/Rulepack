import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const BodySchema = z.object({
  email: z.string().email().optional(),
  reason: z.string().max(500).optional(),
});

/**
 * Delete a review + cascade its findings. Public endpoint, share-token-gated.
 * Anyone with the share token can request deletion — the token is effectively
 * a capability to modify the review.
 *
 * Also removes any uploaded artifact in storage and any content_seeds/assets.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ share_token: string }> },
) {
  const { share_token } = await params;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // body is optional
  }
  const parsed = BodySchema.safeParse(body);
  const email = parsed.success ? parsed.data.email : undefined;
  const reason = parsed.success ? parsed.data.reason : undefined;

  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data: review } = await db
    .from('reviews')
    .select('id, source_type, source_ref')
    .eq('share_token', share_token)
    .maybeSingle();

  if (!review) {
    return NextResponse.json({ ok: true, not_found: true });
  }

  // Remove uploaded file if zip
  if (review.source_type === 'zip' && review.source_ref.startsWith('uploads/')) {
    await supabase.storage.from('claude-uploads').remove([review.source_ref]).catch(() => {
      /* best effort */
    });
  }

  // Cascade-delete review + findings + content_seeds (via FK)
  await db.from('reviews').delete().eq('id', review.id);

  console.info('[review-delete]', { review_id: review.id, email, reason });

  return NextResponse.json({ ok: true, deleted: true });
}
