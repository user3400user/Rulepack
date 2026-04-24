import { NextResponse } from 'next/server';
import { Resend } from 'resend';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Supabase webhook: fires after a new row in `waitlist_signups`.
 * Sends a welcome email via Resend.
 *
 * Register on Supabase: Database → Webhooks → Create → on INSERT of waitlist_signups.
 * Signed via x-rulepack-webhook-secret header with HMAC-SHA256 (manual setup).
 */
export async function POST(request: Request) {
  const secret = process.env.SUPABASE_WEBHOOK_SECRET;
  const incoming = request.headers.get('x-rulepack-webhook-secret');

  if (secret && incoming !== secret) {
    return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const record = (body as { record?: { email?: string } }).record;
  const email = record?.email;

  if (!email) {
    return NextResponse.json({ ok: false, error: 'missing_email' }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info('[waitlist-welcome] RESEND_API_KEY missing — skipping');
    return NextResponse.json({ ok: true, skipped: 'no_api_key' });
  }

  const resend = new Resend(apiKey);

  await resend.emails.send({
    from: 'Rulepack <hello@rulepack.io>',
    to: email,
    subject: "You're on the Rulepack waitlist",
    text: `Thanks for signing up.

We're launching in July 2026. The first 100 waitlist subscribers get 50% off Pro for 3 months —
you're one of them.

In the meantime: if you want to see what Rulepack will do, run the free review on any of your
existing Claude Code setups at rulepack.io/review. It's live already.

No follow-up emails until launch.

— Rulepack`,
  });

  return NextResponse.json({ ok: true });
}
