import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Uuid } from '@rulepack/db';

interface BlogPayload {
  slug: string;
  title: string;
  description: string;
  mdx: string;
  tags: string[];
  related_solutions: string[];
}

/**
 * "Publishing" a blog post = committing the MDX to Supabase storage under
 * `kit-releases/blog/<slug>.mdx` (with dedicated bucket for SEO content).
 * The `/blog/[slug]` route reads from there at request time (revalidate hourly).
 *
 * Why not straight to git? Because the pipeline is auto-generating and git commits
 * per-post would flood the repo. Supabase storage + revalidate is the pragmatic call.
 */
export async function publishBlog(opts: {
  assetId: Uuid;
  payload: unknown;
  supabase: SupabaseClient<Database>;
  brandId: Uuid;
}): Promise<{ external_id: string; external_url: string }> {
  const payload = opts.payload as BlogPayload;
  if (!payload?.slug || !payload?.mdx) {
    throw new Error('blog payload missing slug or mdx');
  }

  const storagePath = `blog/${payload.slug}.mdx`;

  const { error } = await opts.supabase.storage
    .from('content-blog')
    .upload(storagePath, payload.mdx, {
      contentType: 'text/markdown; charset=utf-8',
      upsert: true,
    });

  if (error) {
    throw new Error(`blog storage upload failed: ${error.message}`);
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rulepack.io';
  const externalUrl = `${siteUrl}/blog/${payload.slug}`;

  return { external_id: payload.slug, external_url: externalUrl };
}
