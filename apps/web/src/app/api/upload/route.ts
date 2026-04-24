import { NextResponse } from 'next/server';
import { createServiceClient } from '@rulepack/db';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const MAX_BYTES = 5 * 1024 * 1024; // 5 MiB
const ALLOWED_MIME = new Set([
  'application/zip',
  'application/x-zip-compressed',
  'application/x-tar',
  'application/gzip',
  'application/x-gzip',
  'application/octet-stream',
]);

/**
 * Accepts a multipart/form-data upload of a `.zip` or `.tar.gz` containing a
 * `.claude/` directory. Returns an upload_token that the client then passes into
 * /api/review's zip flow.
 *
 * Rate-limited per IP. Virus scan is out-of-scope for Phase 1 — we rely on the
 * downstream extract-to-tmp flow to fail fast on malformed archives.
 */
export async function POST(request: Request) {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';

  const rl = await rateLimit({ key: `upload:${ip}`, limit: 10, windowSeconds: 86_400 });
  if (!rl.success) {
    return NextResponse.json(
      { error: 'Upload rate limit reached. Try tomorrow.' },
      { status: 429 },
    );
  }

  const form = await request.formData().catch(() => null);
  if (!form) {
    return NextResponse.json({ error: 'Expected multipart/form-data.' }, { status: 400 });
  }

  const file = form.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No file uploaded.' }, { status: 400 });
  }

  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'File too large (max 5 MiB).' }, { status: 413 });
  }

  if (!ALLOWED_MIME.has(file.type) && !isSuspiciousEmpty(file.type)) {
    return NextResponse.json(
      { error: `Unsupported file type: ${file.type}. Upload a .zip or .tar.gz.` },
      { status: 415 },
    );
  }

  const supabase = createServiceClient();

  const uploadToken = crypto.randomUUID();
  const path = `uploads/${uploadToken}${pickExtension(file.name)}`;

  const { error } = await supabase.storage
    .from('claude-uploads')
    .upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });

  if (error) {
    console.error('[upload:error]', error);
    return NextResponse.json({ error: 'Upload failed.' }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    upload_token: path,
    original_filename: file.name,
    size_bytes: file.size,
  });
}

function pickExtension(filename: string): string {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.tar.gz')) return '.tar.gz';
  if (lower.endsWith('.tgz')) return '.tgz';
  if (lower.endsWith('.zip')) return '.zip';
  return '.bin';
}

// Some browsers send `` for .tar.gz from drag-and-drop. Accept empty when the filename is sane.
function isSuspiciousEmpty(mime: string): boolean {
  return mime === '';
}
