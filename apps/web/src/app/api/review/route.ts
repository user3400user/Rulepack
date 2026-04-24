import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient, scoped } from '@rulepack/db';
import { getInngest } from '@/lib/inngest';
import { rateLimit } from '@/lib/rate-limit';
import { verifyTurnstile } from '@/lib/turnstile';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const ReviewRequestSchema = z.discriminatedUnion('source_type', [
  z.object({
    source_type: z.literal('github'),
    repo: z.string().regex(/^[\w.-]+\/[\w.-]+(#[\w.-]+)?$/, 'Expected "owner/repo" or "owner/repo#ref"'),
    path: z.string().default('.claude'),
  }),
  z.object({
    source_type: z.literal('zip'),
    upload_token: z.string().min(16),
    original_filename: z.string().max(255),
  }),
]);

const ConsentSchema = z.object({
  consent_content_use: z.boolean().default(false),
  consent_snippets: z.boolean().default(false),
});

const BodySchema = z.intersection(
  ReviewRequestSchema,
  ConsentSchema.extend({
    email: z.string().email().optional(),
    turnstile_token: z.string().optional(),
  }),
);

export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const userAgent = request.headers.get('user-agent') ?? null;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  // Rate limit — 5 reviews/day/IP for anonymous
  const rl = await rateLimit({ key: `review:${ip}`, limit: 5, windowSeconds: 86_400 });
  if (!rl.success) {
    return NextResponse.json(
      {
        error: 'Daily review limit reached. Sign up for unlimited reviews.',
        retry_after_seconds: rl.retryAfter,
      },
      { status: 429 },
    );
  }

  // Turnstile after scan #2
  if (rl.count >= 2 && !(await verifyTurnstile(parsed.data.turnstile_token))) {
    return NextResponse.json(
      { error: 'Verification required.', require_turnstile: true },
      { status: 400 },
    );
  }

  if (!BRAND_ID) {
    return NextResponse.json({ error: 'Brand misconfigured.' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const ipHash = await hashIp(ip);

  const sourceRef =
    parsed.data.source_type === 'github'
      ? parsed.data.repo
      : `uploads/${parsed.data.upload_token}`;

  const { data: review, error } = await db
    .from('reviews')
    .insert({
      source_type: parsed.data.source_type,
      source_ref: sourceRef,
      status: 'pending',
      consent_content_use: parsed.data.consent_content_use,
      consent_snippets: parsed.data.consent_snippets,
      ip_hash: ipHash,
    })
    .select('id, share_token')
    .single();

  if (error || !review) {
    console.error('[review:insert-error]', error);
    return NextResponse.json({ error: 'Could not queue review.' }, { status: 500 });
  }

  const inngest = getInngest();
  await inngest.send({
    name: 'review.requested',
    data: {
      review_id: review.id,
      brand_id: BRAND_ID,
      source_type: parsed.data.source_type,
      source_ref: sourceRef,
    },
  });

  return NextResponse.json(
    {
      ok: true,
      review_id: review.id,
      share_token: review.share_token,
      status_url: `/r/${review.share_token}`,
      polling_url: `/api/review/${review.id}/status`,
    },
    { status: 202 },
  );
}

async function hashIp(ip: string): Promise<string> {
  const data = new TextEncoder().encode(ip);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
