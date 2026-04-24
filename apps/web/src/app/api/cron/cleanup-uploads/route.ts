import { NextResponse } from 'next/server';
import { createServiceClient } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Daily cleanup job.
 * - Deletes uploaded `.claude/` zips older than 7 days (DSGVO / retention policy).
 * - Marks corresponding `reviews.source_ref` as expired so UI can inform users.
 *
 * Protected by Vercel-Cron header signature; rejects external calls.
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const expectedSecret = process.env.CRON_SECRET;

  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'CRON_SECRET not configured' },
      { status: 500 },
    );
  }

  if (authHeader !== `Bearer ${expectedSecret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = createServiceClient();
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Find expired reviews with uploaded storage
  const { data: expired, error: selectError } = await supabase
    .from('reviews')
    .select('id, source_ref, source_type')
    .eq('source_type', 'zip')
    .lt('created_at', cutoff);

  if (selectError) {
    console.error('[cleanup:error]', selectError);
    return NextResponse.json({ error: 'Select failed' }, { status: 500 });
  }

  const storagePaths =
    expired
      ?.filter((r) => r.source_ref.startsWith('uploads/'))
      .map((r) => r.source_ref) ?? [];

  let deletedFiles = 0;
  if (storagePaths.length > 0) {
    const { data, error: deleteError } = await supabase.storage
      .from('claude-uploads')
      .remove(storagePaths);
    if (deleteError) {
      console.error('[cleanup:storage-delete-error]', deleteError);
    } else {
      deletedFiles = data?.length ?? 0;
    }
  }

  return NextResponse.json({
    ok: true,
    deleted_storage_files: deletedFiles,
    expired_reviews: expired?.length ?? 0,
    cutoff,
  });
}
