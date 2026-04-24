import type { MetadataRoute } from 'next';
import { createServiceClient } from '@rulepack/db';
import { siteUrl } from '@/lib/seo';

/**
 * One entry per published solution. Public solutions get indexed; private ones
 * are filtered via `status = published`.
 */
export async function solutionsSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const supabase = createServiceClient();
    const { data } = await supabase
      .from('solutions')
      .select('id, updated_at')
      .eq('is_active', true)
      .limit(2000);
    if (!data) return [];

    return data.map((s) => ({
      url: siteUrl(`/solutions/${s.id}`),
      lastModified: s.updated_at ? new Date(s.updated_at) : new Date(),
      priority: 0.6,
      changeFrequency: 'monthly' as const,
    }));
  } catch {
    return [];
  }
}
