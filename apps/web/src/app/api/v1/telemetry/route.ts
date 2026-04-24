import { NextResponse } from 'next/server';
import { z } from 'zod';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

const TelemetrySchema = z.object({
  cli_version: z.string().max(32),
  event: z.enum(['install_success', 'install_failure', 'doctor_run', 'update_check']),
  kit_slug: z.string().max(64).optional(),
  version: z.string().max(32).optional(),
  files_written: z.number().int().nonnegative().optional(),
  files_skipped: z.number().int().nonnegative().optional(),
  conflicts: z.number().int().nonnegative().optional(),
  dry_run: z.boolean().optional(),
  os: z.string().max(32).optional(),
  node_version: z.string().max(32).optional(),
  error_code: z.string().max(64).optional(),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_json' }, { status: 400 });
  }

  const parsed = TelemetrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // Phase 1: edge log only. Future: pipe into Supabase `cli_telemetry` table.
  console.info('[cli-telemetry]', JSON.stringify(parsed.data));

  return NextResponse.json({ ok: true });
}
