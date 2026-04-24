import { ImageResponse } from 'next/og';
import { createServiceClient, scoped } from '@rulepack/db';
import { dimensionsFor, pickTemplate } from './_shared.js';
import { scoreTemplate } from './templates/score.js';
import { findingTemplate } from './templates/finding.js';
import { categoryTemplate } from './templates/category.js';

export const runtime = 'edge';
// Short revalidate lets Vercel/CDN cache the rendered image while keeping
// the response fresh after review status changes.
export const revalidate = 3600;

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

type Template = 'score' | 'finding' | 'category';
type Format = 'social' | 'story';

const TEMPLATE_ROTATION = ['score', 'finding', 'category'] as const;

interface FindingRow {
  title: string;
  severity: string;
  category: string;
  is_top3: boolean;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ reviewId: string }> },
) {
  const { reviewId } = await params;
  const { searchParams } = new URL(request.url);

  const format = (searchParams.get('format') ?? 'social') as Format;
  const requestedTemplate = (searchParams.get('template') ?? 'auto') as Template | 'auto';

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data: review } = await db
    .from('reviews')
    .select('id, score, status, findings:findings(title, severity, category, is_top3)')
    .eq('share_token', reviewId)
    .maybeSingle();

  if (!review || review.status !== 'completed' || review.score === null) {
    return new Response('Not ready', { status: 404 });
  }

  const findings = (review.findings as unknown as FindingRow[] | null) ?? [];
  const topFinding = findings.find((f) => f.is_top3) ?? findings[0];

  const dims = dimensionsFor(format);

  const template: Template =
    requestedTemplate === 'auto'
      ? (pickTemplate(review.id as string, TEMPLATE_ROTATION) as Template)
      : requestedTemplate;

  let jsx;
  if (template === 'finding') {
    jsx = findingTemplate({
      score: review.score ?? 0,
      topFindingTitle: topFinding?.title,
      topFindingSeverity: topFinding?.severity,
      topFindingCategory: topFinding?.category,
      dims,
    });
  } else if (template === 'category') {
    jsx = categoryTemplate({
      score: review.score ?? 0,
      categoryCounts: categoryBuckets(findings),
      dims,
    });
  } else {
    jsx = scoreTemplate({
      score: review.score ?? 0,
      topFindingTitle: topFinding?.title,
      topFindingSeverity: topFinding?.severity,
      dims,
    });
  }

  return new ImageResponse(jsx, {
    width: dims.width,
    height: dims.height,
    headers: {
      // 7 days — matches the upload-retention window so deleted reviews
      // won't have their old OG card plastered across every social CDN.
      'Cache-Control': 'public, no-transform, max-age=604800, stale-while-revalidate=86400',
    },
  });
}

function categoryBuckets(
  findings: FindingRow[],
): Array<{ category: string; count: number; worstSeverity: string }> {
  const order = ['critical', 'high', 'medium', 'low'];
  const rank: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  const map = new Map<string, { count: number; worstSeverity: string }>();
  for (const f of findings) {
    const cur = map.get(f.category);
    if (!cur) {
      map.set(f.category, { count: 1, worstSeverity: f.severity });
    } else {
      cur.count += 1;
      if ((rank[f.severity] ?? 9) < (rank[cur.worstSeverity] ?? 9)) {
        cur.worstSeverity = f.severity;
      }
    }
  }
  return Array.from(map.entries())
    .map(([category, v]) => ({ category, ...v }))
    .sort((a, b) => {
      const da = order.indexOf(a.worstSeverity);
      const db = order.indexOf(b.worstSeverity);
      if (da !== db) return da - db;
      return b.count - a.count;
    });
}
