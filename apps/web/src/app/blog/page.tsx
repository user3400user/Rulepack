import Link from 'next/link';
import { cache } from 'react';
import type { Metadata } from 'next';
import { createServiceClient } from '@rulepack/db';
import { JsonLd } from '@/components/json-ld';
import { PostCard } from '@/components/blog/post-card';
import { TagFilter, type FilterablePost } from '@/components/blog/tag-filter';
import { pageMetadata, breadcrumbSchema } from '@/lib/seo';
import { parsePostMeta, type Frontmatter } from '@/lib/mdx';
import { logger } from '@/lib/logger';

export const metadata: Metadata = pageMetadata({
  title: 'Blog — Claude Code setup case studies & fix tutorials',
  description:
    'Real reviews, real findings, real fixes. Anonymized case studies plus fix tutorials, shipped weekly.',
  path: '/blog',
  keywords: [
    'Claude Code blog',
    'Claude setup case studies',
    'Claude Code fixes',
    'AI pair programming tips',
  ],
});

export const revalidate = 300;

interface IndexEntry {
  slug: string;
  frontmatter: Frontmatter;
  readingTime: { text: string; minutes: number };
  publishedAt: Date;
}

// Pagination is handled client-side once we exceed this, but for v1 we just
// render all posts — first wave of content is <20 posts. Revisit when traffic
// data suggests infinite-scroll pays off.
const POSTS_PER_PAGE = 24;

export default async function BlogIndexPage() {
  const entries = await fetchBlogIndex();
  const ldSchema = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Blog', path: '/blog' },
  ]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-16">
      <JsonLd schema={ldSchema} />

      <Link
        href="/"
        className="font-mono text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        ← back
      </Link>

      <header className="mt-6 max-w-2xl">
        <h1 className="text-4xl font-semibold tracking-tight">Blog</h1>
        <p className="mt-3 text-base leading-relaxed text-muted-foreground">
          Anonymized case studies from real Claude Code reviews, plus fix tutorials and patterns
          teams can copy. Updated as reviews complete.
        </p>
      </header>

      {entries.length === 0 ? (
        <EmptyState />
      ) : (
        <BlogGrid entries={entries.slice(0, POSTS_PER_PAGE)} />
      )}
    </main>
  );
}

function BlogGrid({ entries }: { entries: IndexEntry[] }) {
  const tagCounts = new Map<string, number>();
  for (const entry of entries) {
    for (const tag of entry.frontmatter.tags) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }
  const tags = Array.from(tagCounts.entries())
    .filter(([, count]) => count > 0)
    .map(([name, count]) => ({ name, count }));

  const posts: FilterablePost[] = entries.map((entry) => ({
    slug: entry.slug,
    tags: entry.frontmatter.tags,
    node: (
      <PostCard
        slug={entry.slug}
        frontmatter={entry.frontmatter}
        readingTime={entry.readingTime.text}
        featured={entry.frontmatter.featured === true}
      />
    ),
  }));

  return (
    <section className="mt-10">
      <TagFilter tags={tags} posts={posts} />
    </section>
  );
}

function EmptyState() {
  return (
    <section className="mt-12 rounded-xl border border-dashed border-border bg-muted/20 p-10 text-center sm:p-16">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
        On deck
      </p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight">
        No posts yet — first case study lands this week.
      </h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground">
        Each Rulepack review surfaces patterns worth sharing. The first batch gets the pipe treatment
        and lands here. Want an early heads-up?
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md bg-foreground px-4 py-2 font-mono text-xs uppercase tracking-wider text-background transition-opacity hover:opacity-90"
        >
          Join the waitlist
        </Link>
        <Link
          href="/rubric"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-background/60 px-4 py-2 font-mono text-xs uppercase tracking-wider text-foreground transition-colors hover:border-foreground/40"
        >
          Read the rubric
        </Link>
      </div>
    </section>
  );
}

/**
 * Fetch blog index from Supabase Storage. Lightweight — we only parse
 * frontmatter + reading-time, never compile full MDX here.
 *
 * Failure modes: if storage is down, return empty array and log. The page
 * then renders the empty state rather than crashing.
 *
 * Wrapped in `React.cache` so any sibling render-tree consumer (sitemap,
 * sub-components) sharing this request de-dup's to a single storage listing.
 */
const fetchBlogIndex = cache(async (): Promise<IndexEntry[]> => {
  const supabase = createServiceClient();

  const { data: listing, error } = await supabase.storage.from('content-blog').list('blog', {
    limit: 100,
    sortBy: { column: 'created_at', order: 'desc' },
  });

  if (error) {
    logger.error('blog_index_list_failed', { error: error.message });
    return [];
  }
  if (!listing) return [];

  const entries = await Promise.all(
    listing
      .filter((item) => item.name.endsWith('.mdx'))
      .map(async (item) => {
        const slug = item.name.replace(/\.mdx$/, '');
        const { data: file, error: dlError } = await supabase.storage
          .from('content-blog')
          .download(`blog/${item.name}`);
        if (dlError || !file) {
          logger.warn('blog_index_download_failed', {
            slug,
            error: dlError?.message,
          });
          return null;
        }

        try {
          const content = await file.text();
          const { frontmatter, readingTime } = parsePostMeta(content, slug);
          const publishedAt = resolvePublishedDate(frontmatter.date, item.created_at);

          return {
            slug,
            frontmatter,
            readingTime,
            publishedAt,
          } satisfies IndexEntry;
        } catch (parseError) {
          logger.warn('blog_index_parse_failed', {
            slug,
            error: parseError instanceof Error ? parseError.message : 'unknown',
          });
          return null;
        }
      }),
  );

  const filtered = entries.filter((e): e is IndexEntry => e !== null);

  // Featured posts pinned to top, then by date desc.
  filtered.sort((a, b) => {
    const aFeat = a.frontmatter.featured === true ? 1 : 0;
    const bFeat = b.frontmatter.featured === true ? 1 : 0;
    if (aFeat !== bFeat) return bFeat - aFeat;
    return b.publishedAt.getTime() - a.publishedAt.getTime();
  });

  return filtered;
});

function resolvePublishedDate(
  frontmatterDate: string,
  storageCreatedAt: string | null | undefined,
): Date {
  const fm = new Date(frontmatterDate);
  if (!Number.isNaN(fm.getTime())) return fm;
  if (storageCreatedAt) return new Date(storageCreatedAt);
  return new Date();
}
