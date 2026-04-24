import { NextResponse } from 'next/server';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { createServiceClient, scoped } from '@rulepack/db';
import { Resend } from 'resend';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const EventSchema = z.object({
  meta: z.object({
    event_name: z.string(),
    custom_data: z.record(z.unknown()).optional(),
  }),
  data: z.object({
    id: z.string(),
    type: z.string(),
    attributes: z.record(z.unknown()),
  }),
});

export async function POST(request: Request) {
  const secret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, error: 'webhook_secret_missing' }, { status: 500 });
  }

  const rawBody = await request.text();
  const signature = request.headers.get('x-signature') ?? '';

  if (!verifySignature(rawBody, signature, secret)) {
    return NextResponse.json({ ok: false, error: 'invalid_signature' }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const parsed = EventSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'schema_error' }, { status: 400 });
  }

  const { meta, data } = parsed.data;

  try {
    switch (meta.event_name) {
      case 'order_created':
        await handleOrderCreated(data);
        break;
      case 'order_refunded':
        await handleOrderRefunded(data);
        break;
      case 'subscription_created':
      case 'subscription_resumed':
        await handleSubscriptionActivated(data);
        break;
      case 'subscription_cancelled':
      case 'subscription_expired':
        await handleSubscriptionDeactivated(data);
        break;
      default:
        console.info('[ls-webhook:ignored]', meta.event_name);
    }
  } catch (err) {
    console.error('[ls-webhook:error]', meta.event_name, err);
    return NextResponse.json({ ok: false, error: 'processing_error' }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}

function verifySignature(rawBody: string, headerSignature: string, secret: string): boolean {
  const hmac = createHmac('sha256', secret);
  const digest = hmac.update(rawBody).digest('hex');

  try {
    return timingSafeEqual(Buffer.from(digest), Buffer.from(headerSignature));
  } catch {
    return false;
  }
}

async function handleOrderCreated(event: { id: string; attributes: Record<string, unknown> }) {
  const attrs = event.attributes as {
    user_email?: string;
    first_order_item?: { variant_id?: number; product_id?: number; product_name?: string };
    total?: number;
    currency?: string;
  };

  const email = attrs.user_email ?? '';
  const productId = attrs.first_order_item?.product_id?.toString() ?? null;
  const amount = attrs.total ?? 0; // LS returns minor units
  const currency = attrs.currency ?? 'CHF';

  if (!email) throw new Error('order_created: missing user_email');
  if (!productId) throw new Error('order_created: missing product_id');
  if (!BRAND_ID) throw new Error('order_created: BRAND_ID not configured');

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  // Find matching kit by Lemon Squeezy product id
  const { data: kit } = await db
    .from('kits')
    .select('id, slug, name')
    .eq('lemon_squeezy_product_id', productId)
    .maybeSingle();

  if (!kit) {
    console.warn('[ls-webhook] order_created without matching kit', productId);
    return;
  }

  // Create or update user
  const { data: user } = await db
    .from('users')
    .upsert(
      { email, lemon_squeezy_customer_id: event.id },
      { onConflict: 'brand_id,email' },
    )
    .select('id')
    .single();

  // Create order
  const { data: order } = await db
    .from('orders')
    .insert({
      email,
      kit_id: kit.id,
      amount_chf: amount,
      currency,
      lemon_squeezy_order_id: event.id,
      status: 'paid',
      paid_at: new Date().toISOString(),
      user_id: user?.id ?? null,
    })
    .select('id')
    .single();

  // Generate license key
  const licenseKey = generateLicenseKey();
  await db.from('licenses').insert({
    user_id: user?.id ?? null,
    kit_id: kit.id,
    order_id: order?.id ?? null,
    license_key: licenseKey,
    is_active: true,
  });

  // Send order-confirmation email
  await sendOrderConfirmEmail({
    email,
    kitSlug: kit.slug,
    kitName: kit.name,
    licenseKey,
  });
}

async function handleOrderRefunded(event: { id: string; attributes: Record<string, unknown> }) {
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  // Mark order refunded
  await db
    .from('orders')
    .update({ status: 'refunded', refunded_at: new Date().toISOString() })
    .eq('lemon_squeezy_order_id', event.id);

  // Revoke licenses for that order
  const { data: order } = await db
    .from('orders')
    .select('id')
    .eq('lemon_squeezy_order_id', event.id)
    .maybeSingle();

  if (order) {
    await db
      .from('licenses')
      .update({ is_active: false, revoked_at: new Date().toISOString() })
      .eq('order_id', order.id);
  }
}

async function handleSubscriptionActivated(event: { id: string; attributes: Record<string, unknown> }) {
  const attrs = event.attributes as { user_email?: string; renews_at?: string };
  if (!attrs.user_email || !BRAND_ID) return;

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  await db.from('users').upsert(
    {
      email: attrs.user_email,
      pro_tier_active: true,
      pro_tier_expires_at: attrs.renews_at ?? null,
      lemon_squeezy_customer_id: event.id,
    },
    { onConflict: 'brand_id,email' },
  );
}

async function handleSubscriptionDeactivated(event: { id: string; attributes: Record<string, unknown> }) {
  const attrs = event.attributes as { user_email?: string };
  if (!attrs.user_email || !BRAND_ID) return;

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  await db.from('users').update({ pro_tier_active: false }).eq('email', attrs.user_email);
}

function generateLicenseKey(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O/1/I for clarity
  const segment = () =>
    Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `RP-${segment()}-${segment()}-${segment()}`;
}

async function sendOrderConfirmEmail(opts: {
  email: string;
  kitSlug: string;
  kitName: string;
  licenseKey: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.warn('[ls-webhook] RESEND_API_KEY not set — skipping email');
    return;
  }

  const resend = new Resend(apiKey);

  await resend.emails.send({
    from: 'Rulepack <hello@rulepack.io>',
    to: opts.email,
    subject: `Your ${opts.kitName} is ready — install in one line`,
    text: `Thanks for picking up ${opts.kitName}.

Install command (paste into your project terminal):

  npx rulepack-cli@latest install ${opts.kitSlug} --license ${opts.licenseKey}

Your license key:
  ${opts.licenseKey}

This key also unlocks 30 days of Rulepack Pro — unlimited reviews with full fixes
and access to the solution library. No action needed; it's on by default.

Questions? Reply to this email.

— Rulepack`,
  });
}
