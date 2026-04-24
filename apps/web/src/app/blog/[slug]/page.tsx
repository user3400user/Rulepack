import Link from 'next/link';
import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createServiceClient } from '@rulepack/db';
import { JsonLd } from '@/components/json-ld';
import { MdxBody } from '@/components/blog/mdx-body';
import { PostMeta } from '@/components/blog/post-meta';
import { RelatedPosts } from '@/components/blog/related-posts';
import { TableOfContents } from '@/components/blog/toc';
import { articleSchema, breadcrumbSchema, pageMetadata } from '@/lib/seo';
import { compilePost, parsePostMeta, type PostSummary } from '@/lib/mdx';
import { logger } from '@/lib/logger';

export const revalidate = 300;
// Unknown slugs hit the fallback; known slugs are pre-rendered at build time.
export const dynamicParams = true;

interface PageProps {
  params: Promise<{ slug: string }>;
}

// ---------------------------------------------------------------------------
// Metadata + static params
// ---------------------------------------------------------------------------

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const source = await downloadPostSource(slug);
  if (!source) return { title: 'Not found' };

  const { frontmatter } = parsePostMeta(source, slug);
  const publishedIso = toIsoSafe(frontmatter.date);

  return pageMetadata({
    title: frontmatter.title,
    description: frontmatter.description,
    path: `/blog/${slug}`,
    keywords: frontmatter.tags,
    og: {
      type: 'article',
      publishedTime: publishedIso,
      authors: frontmatter.author ? [frontmatter.author] : undefined,
      image: frontmatter.cover,
    },
  });
}

function toIsoSafe(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return d.toISOString();
}

export async function generateStaticParams(): Promise<Array<{ slug: string }>> {
  const slugs = await listPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const source = await downloadPostSource(slug);
  if (!source) notFound();

  const post = await compilePost(source, slug).catch((error) => {
    logger.error('blog_post_compile_failed', {
      slug,
      error: error instanceof Error ? error.message : 'unknown',
    });
    return null;
  });
  if (!post) notFound();

  const related = await fetchRelatedPosts({
    currentSlug: slug,
    tags: post.frontmatter.tags,
    limit: 3,
  });

  const publishedIso = toIsoSafe(post.frontmatter.date);
  const ldSchemas = [
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Blog', path: '/blog' },
      { name: post.frontmatter.title, path: `/blog/${slug}` },
    ]),
    articleSchema({
      headline: post.frontmatter.title,
      description: post.frontmatter.description,
      path: `/blog/${slug}`,
      datePublished: publishedIso,
      authorName: post.frontmatter.author,
      image: post.frontmatter.cover,
      keywords: post.frontmatter.tags,
    }),
  ];

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 lg:py-16">
      <JsonLd schema={ldSchemas} />

      <Link
        href="/blog"
        className="font-mono text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        ← back to blog
      </Link>

      <div className="mt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_220px] lg:gap-12">
        <article className="max-w-3xl">
          <header>
            {post.frontmatter.category && (
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                {post.frontmatter.category}
              </p>
            )}
            <h1 className="mt-3 text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
              {post.frontmatter.title}
            </h1>
            {post.frontmatter.description && (
              <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
                {post.frontmatter.description}
              </p>
            )}
            <PostMeta frontmatter={post.frontmatter} readingTime={post.readingTime.text} />
          </header>

          <div className="mt-10">
            <MdxBody>{post.content}</MdxBody>
          </div>

          <footer className="mt-16 rounded-xl border border-border bg-muted/30 p-6">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Audit your own setup
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              Run a free review of your <code className="rounded bg-background/60 px-1 py-0.5 font-mono text-[13px]">.claude/</code> directory
              — get the top 3 findings for free, unlock the rest with Pro.
            </p>
            <Link
              href="/review"
              className="mt-4 inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2 font-mono text-xs uppercase tracking-wider text-background transition-opacity hover:opacity-90"
            >
              Start free review →
            </Link>
          </footer>

          <RelatedPosts posts={related} />
        </article>

        <aside className="hidden lg:block">
          <TableOfContents headings={post.headings} />
        </aside>
      </div>
    </main>
  );
}

// ---------------------------------------------------------------------------
// Data access
// ---------------------------------------------------------------------------

// `downloadPostSource` is called from BOTH `generateMetadata` and the page body
// during the same render. `React.cache` collapses those two storage round-trips
// to one per request.
const downloadPostSource = cache(async (slug: string): Promise<string | null> => {
  const supabase = createServiceClient();
  const { data, error } = await supabase.storage
    .from('content-blog')
    .download(`blog/${slug}.mdx`);

  if (error || !data) {
    if (error && error.message !== 'Object not found') {
      logger.warn('blog_post_download_failed', { slug, error: error.message });
    }
    return null;
  }

  return data.text();
});

async function listPostSlugs(): Promise<string[]> {
  try {
    const supabase = createServiceClient();
    const { data, error } = await supabase.storage.from('content-blog').list('blog', {
      limit: 200,
    });
    if (error || !data) {
      logger.warn('blog_static_params_list_failed', { error: error?.message });
      return [];
    }
    return data
      .filter((item) => item.name.endsWith('.mdx'))
      .map((item) => item.name.replace(/\.mdx$/, ''));
  } catch (error) {
    // Build-time safety: if env vars aren't set during a preview build, don't crash.
    logger.warn('blog_static_params_unavailable', {
      error: error instanceof Error ? error.message : 'unknown',
    });
    return [];
  }
}

// ---------------------------------------------------------------------------
// Related-post selection
// ---------------------------------------------------------------------------

interface RelatedRequest {
  currentSlug: string;
  tags: string[];
  limit: number;
}

// Wrapped in `React.cache` — if any sibling render-tree consumer requests the
// same related set in the same render, we dedupe to a single Supabase listing.
const fetchRelatedPosts = cache(async (req: RelatedRequest): Promise<PostSummary[]> => {
  const supabase = createServiceClient();
  const { data: listing, error } = await supabase.storage.from('content-blog').list('blog', {
    limit: 100,
    sortBy: { column: 'created_at', order: 'desc' },
  });
  if (error || !listing) return [];

  const candidates = await Promise.all(
    listing
      .filter((item) => item.name.endsWith('.mdx'))
      .map(async (item) => {
        const slug = item.name.replace(/\.mdx$/, '');
        if (slug === req.currentSlug) return null;
        const { data: file } = await supabase.storage
          .from('content-blog')
          .download(`blog/${item.name}`);
        if (!file) return null;
        try {
          const content = await file.text();
          const { frontmatter, readingTime } = parsePostMeta(content, slug);
          return {
            slug,
            frontmatter,
            readingTime,
          } satisfies PostSummary;
        } catch {
          return null;
        }
      }),
  );

  const valid = candidates.filter((c): c is PostSummary => c !== null);

  // Score by shared tag count, tie-break by recency.
  const scored = valid
    .map((post) => {
      const overlap = post.frontmatter.tags.filter((t) => req.tags.includes(t)).length;
      const ts = new Date(post.frontmatter.date).getTime() || 0;
      return { post, overlap, ts };
    })
    .sort((a, b) => {
      if (b.overlap !== a.overlap) return b.overlap - a.overlap;
      return b.ts - a.ts;
    });

  return scored.slice(0, req.limit).map((entry) => entry.post);
});
