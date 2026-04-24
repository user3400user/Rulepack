'use client';

import { useEffect, useState } from 'react';
import type { Heading } from '@/lib/mdx';
import { cn } from '@/lib/cn';

interface TocProps {
  headings: Heading[];
}

/**
 * Sticky table-of-contents for blog posts. Desktop only (`lg+`); on smaller
 * screens it's hidden and the reader scrolls through headings inline.
 *
 * Active heading tracking uses IntersectionObserver. We observe each heading
 * and keep the most recently-intersected one active. This is simpler than
 * maintaining a stack and handles fast scrolls gracefully.
 */
export function TableOfContents({ headings }: TocProps) {
  const [activeSlug, setActiveSlug] = useState<string | null>(headings[0]?.slug ?? null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (headings.length === 0) return;

    const elements = headings
      .map((h) => document.getElementById(h.slug))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    // Rootmargin top offset avoids flashing when a section enters but its
    // heading is still above the viewport.
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        if (visible.length > 0 && visible[0]?.target.id) {
          setActiveSlug(visible[0].target.id);
        }
      },
      {
        rootMargin: '-80px 0px -60% 0px',
        threshold: [0, 1],
      },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  return (
    <nav aria-label="Table of contents" className="sticky top-24 hidden lg:block">
      <p className="mb-3 font-mono text-xs uppercase tracking-wider text-muted-foreground">
        On this page
      </p>
      <ul className="space-y-1 border-l border-border">
        {headings.map((heading) => {
          const isActive = heading.slug === activeSlug;
          return (
            <li key={heading.slug}>
              <a
                href={`#${heading.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  const target = document.getElementById(heading.slug);
                  if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    // Update hash without smashing back-button behavior
                    history.replaceState(null, '', `#${heading.slug}`);
                    setActiveSlug(heading.slug);
                  }
                }}
                className={cn(
                  '-ml-px block border-l-2 py-1 pl-4 text-sm transition-colors',
                  heading.depth === 3 && 'pl-7 text-xs',
                  isActive
                    ? 'border-foreground text-foreground'
                    : 'border-transparent text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                )}
              >
                {heading.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
