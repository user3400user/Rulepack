import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';
import { listAllFixes } from '@/lib/fixes-data';

/**
 * One entry per programmatic /fixes/[slug] page. Data comes from rubric.yaml
 * via the `fixes-data` module so adding a new rubric check auto-generates a
 * sitemap entry without touching this file.
 */
export async function fixesSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const fixes = await listAllFixes();
    const now = new Date();
    return fixes.map((fix) => ({
      url: siteUrl(`/fixes/${fix.slug}`),
      lastModified: now,
      priority: 0.7,
      changeFrequency: 'monthly' as const,
    }));
  } catch {
    return [];
  }
}
