import type { Frontmatter } from '@/lib/mdx';

interface PostMetaProps {
  frontmatter: Frontmatter;
  readingTime: string;
}

/**
 * Dense meta strip rendered below the post title. Date, reading time, tags.
 * All three are optional — render only what's present.
 */
export function PostMeta({ frontmatter, readingTime }: PostMetaProps) {
  const date = new Date(frontmatter.date);
  const dateLabel = Number.isNaN(date.getTime())
    ? frontmatter.date
    : date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 border-y border-border/60 py-4 font-mono text-xs text-muted-foreground">
      <div className="flex items-center gap-1.5">
        <span aria-hidden="true" className="h-1 w-1 rounded-full bg-foreground/40" />
        <time dateTime={frontmatter.date}>{dateLabel}</time>
      </div>
      <div className="flex items-center gap-1.5">
        <span aria-hidden="true" className="h-1 w-1 rounded-full bg-foreground/40" />
        <span>{readingTime}</span>
      </div>
      {frontmatter.category && (
        <div className="flex items-center gap-1.5">
          <span aria-hidden="true" className="h-1 w-1 rounded-full bg-foreground/40" />
          <span className="uppercase tracking-wider">{frontmatter.category}</span>
        </div>
      )}
      {frontmatter.tags.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
          {frontmatter.tags.map((tag) => (
            <li
              key={tag}
              className="rounded-full border border-border bg-background/50 px-2 py-0.5 uppercase tracking-wide"
            >
              #{tag}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
