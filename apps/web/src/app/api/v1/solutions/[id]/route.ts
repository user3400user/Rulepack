import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient, createServiceClient, scoped } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Fetch one solution's file manifest. Pro-gated for solutions where `is_pro_only = true`.
 * Public metadata is fine — files are not exposed here (CLI pulls from signed URLs).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!BRAND_ID) {
    return NextResponse.json({ error: 'brand_misconfigured' }, { status: 500 });
  }

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data: solution } = await db
    .from('solutions')
    .select('id, title, category, stack_tags, skill_level, addresses_checks, current_version, is_pro_only, is_active')
    .eq('id', id)
    .maybeSingle();

  if (!solution || !solution.is_active) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  if (solution.is_pro_only) {
    const cookieStore = await cookies();
    const auth = createServerClient({
      getCookie: (name) => cookieStore.get(name)?.value,
      setCookie: (name, value, options) => {
        try {
          cookieStore.set(name, value, options);
        } catch {
          // noop
        }
      },
    });
    const { data: { user } } = await auth.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: 'pro_required', message: 'This solution requires a Pro subscription.' },
        { status: 402 },
      );
    }

    const { data: userRow } = await db
      .from('users')
      .select('pro_tier_active')
      .eq('id', user.id)
      .maybeSingle();

    if (!userRow?.pro_tier_active) {
      return NextResponse.json(
        { error: 'pro_required', message: 'Your Pro subscription is not active.' },
        { status: 402 },
      );
    }
  }

  // Fetch file manifest + signed URLs for each file (10-min TTL)
  const { data: files } = await db.raw
    .from('solution_files')
    .select('path, version, checksum_sha256')
    .eq('solution_id', id)
    .eq('version', solution.current_version);

  const fileManifest = await Promise.all(
    (files ?? []).map(async (f) => {
      const storagePath = `solutions/${id}/${f.version}/${f.path}`;
      const { data: signed } = await supabase.storage.from('kit-releases').createSignedUrl(storagePath, 600);
      return {
        path: f.path,
        checksum_sha256: f.checksum_sha256,
        download_url: signed?.signedUrl,
      };
    }),
  );

  return NextResponse.json({
    id: solution.id,
    title: solution.title,
    version: solution.current_version,
    category: solution.category,
    files: fileManifest,
  });
}
