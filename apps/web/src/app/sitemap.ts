import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/seo';
import { blogSitemapEntries } from '@/lib/sitemap-sources/blog';
import { fixesSitemapEntries } from '@/lib/sitemap-sources/fixes';
import { solutionsSitemapEntries } from '@/lib/sitemap-sources/solutions';

// Sitemap changes slowly (new blog posts, new solutions). Hourly rebuild keeps
// crawler load + Supabase calls low without letting new content sit unindexed.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: siteUrl('/'), lastModified: now, priority: 1.0, changeFrequency: 'weekly' },
    { url: siteUrl('/review'), lastModified: now, priority: 0.9, changeFrequency: 'weekly' },
    { url: siteUrl('/pro'), lastModified: now, priority: 0.9, changeFrequency: 'weekly' },
    { url: siteUrl('/quiz'), lastModified: now, priority: 0.8, changeFrequency: 'monthly' },
    { url: siteUrl('/about'), lastModified: now, priority: 0.5, changeFrequency: 'monthly' },
    { url: siteUrl('/blog'), lastModified: now, priority: 0.9, changeFrequency: 'daily' },
    { url: siteUrl('/fixes'), lastModified: now, priority: 0.8, changeFrequency: 'weekly' },
    { url: siteUrl('/kits/security-baseline'), lastModified: now, priority: 0.9, changeFrequency: 'weekly' },
    { url: siteUrl('/kits/founders-os'), lastModified: now, priority: 0.9, changeFrequency: 'weekly' },
    { url: siteUrl('/legal/privacy'), lastModified: now, priority: 0.3, changeFrequency: 'yearly' },
    { url: siteUrl('/legal/terms'), lastModified: now, priority: 0.3, changeFrequency: 'yearly' },
    { url: siteUrl('/legal/refunds'), lastModified: now, priority: 0.3, changeFrequency: 'yearly' },
    { url: siteUrl('/legal/impressum'), lastModified: now, priority: 0.3, changeFrequency: 'yearly' },
  ];

  // Dynamic sources — each helper fails soft (returns []) so a broken source
  // never breaks the whole sitemap. Logged errors bubble up through Sentry.
  const [blog, fixes, solutions] = await Promise.all([
    blogSitemapEntries().catch(() => []),
    fixesSitemapEntries().catch(() => []),
    solutionsSitemapEntries().catch(() => []),
  ]);

  return [...staticRoutes, ...blog, ...fixes, ...solutions];
}
