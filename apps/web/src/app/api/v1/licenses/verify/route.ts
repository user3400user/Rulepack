import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const RequestSchema = z.object({
  kit_slug: z.string().min(1).max(64),
  license_key: z.string().min(8).max(256),
});

/**
 * CLI-facing license verification.
 * POST /api/v1/licenses/verify
 *
 * Returns a signed tarball URL + SHA256 checksum if the license is valid.
 * The CLI caches the license-key → verify mapping for 1h to reduce load.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ valid: false, reason: 'invalid_json' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { valid: false, reason: 'invalid_request', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (!BRAND_ID) {
    return NextResponse.json({ valid: false, reason: 'brand_misconfigured' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  // Join licenses → kits to validate slug matches.
  const { data: license } = await db
    .from('licenses')
    .select('id, kit_id, is_active, revoked_at, kit:kits(slug, name, version, lemon_squeezy_product_id)')
    .eq('license_key', parsed.data.license_key)
    .maybeSingle();

  if (!license || !license.is_active || license.revoked_at) {
    return NextResponse.json({ valid: false, reason: 'license_invalid_or_revoked' });
  }

  const kit = license.kit as unknown as { slug: string; name: string; version: string };
  if (!kit || kit.slug !== parsed.data.kit_slug) {
    return NextResponse.json({
      valid: false,
      reason: `license_for_different_kit: ${kit?.slug ?? 'unknown'}`,
    });
  }

  // Generate signed tarball URL via Supabase Storage (10-min TTL)
  const storagePath = `kits/${kit.slug}/${kit.version}/kit.tar.gz`;
  const { data: signed, error: signError } = await supabase.storage
    .from('kit-releases')
    .createSignedUrl(storagePath, 600);

  if (signError || !signed) {
    console.error('[license-verify:sign-error]', signError);
    return NextResponse.json(
      { valid: false, reason: 'kit_tarball_unavailable' },
      { status: 500 },
    );
  }

  // Checksum lookup — stored alongside the tarball via the release pipeline.
  const { data: checksumFile } = await supabase.storage
    .from('kit-releases')
    .download(`${storagePath}.sha256`);
  const checksum = checksumFile ? (await checksumFile.text()).trim() : '';

  // Record activation timestamp on first verify
  if (!license.is_active) {
    // shouldn't happen because we already filtered, but defensive
  }
  await db.from('licenses').update({ activated_at: new Date().toISOString() }).eq('id', license.id);

  return NextResponse.json({
    valid: true,
    kit_slug: kit.slug,
    kit_name: kit.name,
    tarball_url: signed.signedUrl,
    tarball_sha256: checksum,
    version: kit.version,
  });
}
