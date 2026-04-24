import type { MetadataRoute } from 'next';
import { createServiceClient } from '@rulepack/db';
import { siteUrl } from '@/lib/seo';

/**
 * Pull published blog posts from Supabase Storage `content-blog` bucket.
 * The blog feature reads MDX files from Supabase Storage — we index by filename slug.
 */
export async function blogSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  try {
    const supabase = createServiceClient();
    // Blog reader lists from the `blog/` subfolder — keep the sitemap aligned
    // or we'd index slugs that don't resolve.
    const { data, error } = await supabase.storage
      .from('content-blog')
      .list('blog', { limit: 500, sortBy: { column: 'name', order: 'asc' } });
    if (error || !data) return [];

    return data
      .filter((f) => f.name.endsWith('.mdx') || f.name.endsWith('.md'))
      .map((f) => {
        const slug = f.name.replace(/\.mdx?$/, '');
        return {
          url: siteUrl(`/blog/${slug}`),
          lastModified: f.updated_at ? new Date(f.updated_at) : new Date(),
          priority: 0.7,
          changeFrequency: 'monthly' as const,
        };
      });
  } catch {
    return [];
  }
}
