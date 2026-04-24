import { NextResponse } from 'next/server';
import { loadRubric } from '@rulepack/content-pipeline/rubric';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Public rubric export.
 * Useful for: transparency (devs can see what we check for before running a review),
 * docs generation, and future third-party integrations.
 */
export async function GET() {
  try {
    const { rubric } = loadRubric();
    // Drop the `source_of_truth` field — that's internal.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { source_of_truth, ...publicRubric } = rubric as typeof rubric & {
      source_of_truth?: string;
    };
    return NextResponse.json(publicRubric, {
      headers: { 'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600' },
    });
  } catch (err) {
    console.error('[rubric:load-error]', err);
    return NextResponse.json({ error: 'rubric_load_failed' }, { status: 500 });
  }
}
