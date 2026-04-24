'use client';

import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface FilterablePost {
  slug: string;
  tags: string[];
  node: ReactNode;
}

interface TagFilterProps {
  tags: Array<{ name: string; count: number }>;
  posts: FilterablePost[];
  gridClassName?: string;
}

/**
 * Client-side tag filter + post grid. The filter holds its own state; the grid
 * is rendered from pre-built post nodes (server components are pre-serialized).
 *
 * Single-select semantics (click again to clear). No URL-sync in v1 — the
 * canonical blog index has to stay cacheable without query params.
 */
export function TagFilter({ tags, posts, gridClassName }: TagFilterProps) {
  const [active, setActive] = useState<string | null>(null);

  const sortedTags = useMemo(
    () => [...tags].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
    [tags],
  );

  const total = posts.length;

  const filtered = useMemo(() => {
    if (active === null) return posts;
    return posts.filter((post) => post.tags.includes(active));
  }, [posts, active]);

  return (
    <>
      <div
        role="toolbar"
        aria-label="Filter posts by tag"
        className="-mx-1 flex flex-wrap items-center gap-2"
      >
        <TagChip
          label="All"
          count={total}
          active={active === null}
          onClick={() => setActive(null)}
        />
        {sortedTags.map((tag) => (
          <TagChip
            key={tag.name}
            label={tag.name}
            count={tag.count}
            active={active === tag.name}
            onClick={() => setActive(active === tag.name ? null : tag.name)}
          />
        ))}
      </div>

      {filtered.length === 0 ? (
        <div
          className="mt-10 rounded-xl border border-dashed border-border bg-muted/10 p-10 text-center"
          role="status"
          aria-live="polite"
        >
          <p className="font-mono text-sm text-muted-foreground">
            No posts match <span className="text-foreground">{active}</span>.
          </p>
          <button
            type="button"
            onClick={() => setActive(null)}
            className="mt-3 font-mono text-xs uppercase tracking-wider text-foreground underline underline-offset-4"
          >
            Clear filter
          </button>
        </div>
      ) : (
        <ul
          aria-label="Blog posts"
          className={cn(
            'mt-10 grid list-none gap-6 p-0 sm:grid-cols-2 lg:grid-cols-3',
            gridClassName,
          )}
        >
          {filtered.map((post) => (
            <li key={post.slug} className="list-none">
              {post.node}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

interface TagChipProps {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

function TagChip({ label, count, active, onClick }: TagChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs uppercase tracking-wide transition-colors',
        active
          ? 'border-foreground bg-foreground text-background'
          : 'border-border bg-background/60 text-muted-foreground hover:border-foreground/40 hover:text-foreground',
      )}
    >
      <span>{label}</span>
      <span
        className={cn(
          'tabular-nums',
          active ? 'text-background/70' : 'text-muted-foreground/70',
        )}
      >
        {count}
      </span>
    </button>
  );
}
