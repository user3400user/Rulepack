import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

const RequestSchema = z.object({
  license_key: z.string().min(8).max(256).optional(),
  pro_token: z.string().min(8).max(512).optional(),
});

/**
 * `rulepack add <id>` support endpoint.
 *
 * Returns signed download URLs for a single solution's files + manifest.
 * Gated on either:
 *   - valid license_key (any active kit license on this brand)
 *   - valid pro_token from a Pro subscription
 *
 * Solutions shipped inside purchased kits are NOT unlocked here — the kit tarball
 * contains them directly. This endpoint unlocks the Pro-only library solutions.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 });
  }

  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data: solution } = await db
    .from('solutions')
    .select('id, title, current_version, is_pro_only, is_active')
    .eq('id', id)
    .maybeSingle();

  if (!solution || !solution.is_active) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  if (solution.is_pro_only) {
    const authorized = await verifyAccess(parsed.data.license_key, parsed.data.pro_token, db);
    if (!authorized) {
      return NextResponse.json(
        { error: 'pro_required', message: 'This solution requires an active Pro subscription.' },
        { status: 402 },
      );
    }
  }

  const { data: files } = await db.raw
    .from('solution_files')
    .select('path, version, checksum_sha256')
    .eq('solution_id', id)
    .eq('version', solution.current_version);

  const manifest = await Promise.all(
    (files ?? []).map(async (f) => {
      const storagePath = `solutions/${id}/${f.version}/${f.path}`;
      const { data: signed } = await supabase.storage.from('kit-releases').createSignedUrl(storagePath, 600);
      return {
        path: f.path,
        download_url: signed?.signedUrl ?? null,
        checksum_sha256: f.checksum_sha256,
      };
    }),
  );

  return NextResponse.json({
    solution_id: solution.id,
    version: solution.current_version,
    title: solution.title,
    files: manifest,
  });
}

async function verifyAccess(
  licenseKey: string | undefined,
  proToken: string | undefined,
  db: ReturnType<typeof scoped>,
): Promise<boolean> {
  if (licenseKey) {
    const { data } = await db
      .from('licenses')
      .select('is_active, revoked_at')
      .eq('license_key', licenseKey)
      .maybeSingle();
    if (data?.is_active && !data.revoked_at) return true;
  }

  if (proToken) {
    const { data } = await db
      .from('users')
      .select('pro_tier_active')
      .eq('id', proToken)
      .maybeSingle();
    if (data?.pro_tier_active) return true;
  }

  return false;
}
