import Link from 'next/link';
import Image from 'next/image';
import type { Route } from 'next';
import type { Frontmatter } from '@/lib/mdx';
import { cn } from '@/lib/cn';

interface PostCardProps {
  slug: string;
  frontmatter: Frontmatter;
  readingTime: string;
  featured?: boolean;
}

/**
 * Server-rendered blog card. Tags / cover are optional — renders graceful
 * placeholders so cards stay visually consistent across posts.
 */
export function PostCard({ slug, frontmatter, readingTime, featured }: PostCardProps) {
  const href = `/blog/${slug}` as Route;
  const date = new Date(frontmatter.date);
  const dateLabel = Number.isNaN(date.getTime())
    ? frontmatter.date
    : date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <article
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-xl border border-border bg-muted/20 transition-colors hover:border-foreground/20 hover:bg-muted/40',
        featured && 'md:col-span-2 lg:col-span-2',
      )}
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-gradient-to-br from-muted/60 via-muted/30 to-background">
        {frontmatter.cover ? (
          <Image
            src={frontmatter.cover}
            alt=""
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <PatternPlaceholder category={frontmatter.category} />
        )}
        {featured && (
          <span className="absolute left-3 top-3 rounded-full bg-foreground px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-background">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
          {frontmatter.category && (
            <>
              <span className="uppercase tracking-wider">{frontmatter.category}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <time dateTime={frontmatter.date}>{dateLabel}</time>
          <span aria-hidden="true">·</span>
          <span>{readingTime}</span>
        </div>

        {/* The heading wraps the only link in the card; clicking the title is clearly the affordance.
            We place the link around the title so the card's accessible name is the title itself — and
            the `::before` overlay covers the card click-area without nesting the entire content in <a>. */}
        <h2 className="mt-3 text-lg font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-foreground">
          <Link
            href={href}
            className="outline-none before:absolute before:inset-0 before:content-[''] focus-visible:before:ring-2 focus-visible:before:ring-foreground"
          >
            {frontmatter.title}
          </Link>
        </h2>

        {frontmatter.description && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">
            {frontmatter.description}
          </p>
        )}

        {frontmatter.tags.length > 0 && (
          <ul className="relative z-10 mt-4 flex flex-wrap gap-1.5 pt-1" aria-label="Tags">
            {frontmatter.tags.slice(0, 4).map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-border bg-background/50 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-muted-foreground"
              >
                {tag}
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

/**
 * Deterministic, on-brand pattern placeholder for posts that lack a cover image.
 * Uses a category-keyed color accent so visually distinct without fetching any asset.
 */
function PatternPlaceholder({ category }: { category?: string }) {
  const accent = categoryAccent(category);
  return (
    <div className="relative h-full w-full">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '12px 12px',
          color: 'hsl(var(--foreground))',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 mix-blend-overlay"
        style={{ background: `radial-gradient(circle at 30% 40%, ${accent}, transparent 60%)` }}
      />
      <div className="absolute bottom-4 left-4 font-mono text-[10px] uppercase tracking-[0.2em] text-foreground/60">
        {category ?? 'rulepack'}
      </div>
    </div>
  );
}

function categoryAccent(category?: string): string {
  switch ((category ?? '').toLowerCase()) {
    case 'patterns':
      return 'rgba(59, 130, 246, 0.4)';
    case 'case-study':
      return 'rgba(234, 88, 12, 0.4)';
    case 'tutorial':
      return 'rgba(22, 163, 74, 0.4)';
    case 'deep-dive':
      return 'rgba(168, 85, 247, 0.4)';
    default:
      return 'rgba(148, 163, 184, 0.35)';
  }
}
