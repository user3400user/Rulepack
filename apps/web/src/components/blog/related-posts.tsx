import Link from 'next/link';
import type { Route } from 'next';
import type { PostSummary } from '@/lib/mdx';

interface RelatedPostsProps {
  posts: PostSummary[];
}

/**
 * Rendered below every post. Up to 3 recommendations, selected by shared-tag
 * overlap in the caller. Falls back to "recent" on thin tag overlap.
 */
export function RelatedPosts({ posts }: RelatedPostsProps) {
  if (posts.length === 0) return null;

  return (
    <aside className="mt-16 border-t border-border pt-8">
      <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">Continue reading</p>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => {
          const href = `/blog/${post.slug}` as Route;
          const date = new Date(post.frontmatter.date);
          const dateLabel = Number.isNaN(date.getTime())
            ? post.frontmatter.date
            : date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

          return (
            <li key={post.slug}>
              <Link
                href={href}
                className="group block h-full rounded-lg border border-border bg-muted/10 p-4 transition-colors hover:border-foreground/20 hover:bg-muted/30"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  {post.frontmatter.category ?? 'post'} · {dateLabel}
                </p>
                <h3 className="mt-2 text-sm font-semibold leading-snug text-foreground">
                  {post.frontmatter.title}
                </h3>
                {post.frontmatter.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                    {post.frontmatter.description}
                  </p>
                )}
                <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-muted-foreground group-hover:text-foreground">
                  Read → {post.readingTime.text}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
