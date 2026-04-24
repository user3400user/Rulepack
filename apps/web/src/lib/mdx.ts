import { compileMDX } from 'next-mdx-remote/rsc';
import readingTimePkg from 'reading-time';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypePrettyCode, { type Options as RehypePrettyCodeOptions } from 'rehype-pretty-code';
import rehypeSlug from 'rehype-slug';
import remarkGfm from 'remark-gfm';
import type { ReactElement } from 'react';

/**
 * MDX compilation pipeline for Rulepack blog posts.
 *
 * - Parses YAML frontmatter (no external dep — keep bundle lean)
 * - Renders MDX via next-mdx-remote/rsc (server component)
 * - Adds syntax highlighting via shiki + rehype-pretty-code (github-dark)
 * - Extracts headings for table-of-contents via regex pre-pass (AST visitor here would
 *   require double-compilation; regex over heading markdown is fast + sufficient)
 * - Computes reading time via the `reading-time` package
 *
 * Any file-not-found / empty input is caller's responsibility. This module only compiles.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface Frontmatter {
  title: string;
  description: string;
  date: string;
  tags: string[];
  author?: string;
  cover?: string;
  category?: string;
  featured?: boolean;
}

export interface Heading {
  depth: number;
  text: string;
  slug: string;
}

export interface CompiledPost {
  content: ReactElement;
  frontmatter: Frontmatter;
  readingTime: {
    text: string;
    minutes: number;
    words: number;
  };
  headings: Heading[];
  body: string;
}

export interface PostSummary {
  slug: string;
  frontmatter: Frontmatter;
  readingTime: {
    text: string;
    minutes: number;
  };
}

// ---------------------------------------------------------------------------
// Rehype pretty code — shiki-backed syntax highlighting, pinned to github-dark
// ---------------------------------------------------------------------------

const prettyCodeOptions: RehypePrettyCodeOptions = {
  // Dual-theme would require a CSS toggle on the `html.dark` ancestor; since
  // Rulepack is dark-first with `colorScheme: 'dark'` and no in-app toggle,
  // we pin a single theme to keep output lean and SSR-deterministic.
  theme: 'github-dark',
  keepBackground: false,
  defaultLang: 'plaintext',
  onVisitLine(node) {
    // Preserve empty lines so line-grid rendering stays consistent
    if (node.children.length === 0) {
      node.children = [{ type: 'text', value: ' ' }];
    }
  },
  onVisitHighlightedLine(node) {
    const props = (node.properties ?? {}) as { className?: string[] };
    props.className = [...(props.className ?? []), 'line--highlighted'];
    node.properties = props;
  },
};

// ---------------------------------------------------------------------------
// Frontmatter parsing — minimal YAML subset sufficient for our schema
// ---------------------------------------------------------------------------

const FRONTMATTER_RE = /^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/;

export function splitFrontmatter(source: string): { frontmatter: string; body: string } {
  const match = source.match(FRONTMATTER_RE);
  if (!match || !match[1]) {
    return { frontmatter: '', body: source };
  }
  return { frontmatter: match[1], body: match[2] ?? '' };
}

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseListValue(raw: string): string[] {
  const trimmed = raw.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed
      .slice(1, -1)
      .split(',')
      .map((part) => stripQuotes(part))
      .filter(Boolean);
  }
  // Support block-style list on following lines — not handled here (caller concats)
  return [];
}

function parseBoolean(raw: string): boolean | undefined {
  const v = raw.trim().toLowerCase();
  if (v === 'true') return true;
  if (v === 'false') return false;
  return undefined;
}

/**
 * Parse a subset of YAML sufficient for our frontmatter. Supports:
 *   - scalar: `key: value`
 *   - quoted: `key: "value"` or `key: 'value'`
 *   - inline list: `key: [a, b, c]`
 *   - block list:
 *       key:
 *         - a
 *         - b
 *   - boolean: true/false
 *
 * Returns a plain record. Missing required fields → caller handles defaults.
 */
export function parseFrontmatter(raw: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const lines = raw.split(/\r?\n/);

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    i++;
    if (!line || !line.trim() || line.trim().startsWith('#')) continue;

    const keyMatch = line.match(/^([a-zA-Z_][\w-]*)\s*:\s*(.*)$/);
    if (!keyMatch) continue;

    const key = keyMatch[1];
    const valueRaw = (keyMatch[2] ?? '').trim();
    if (!key) continue;

    // Block list — collect subsequent `-` lines
    if (valueRaw === '') {
      const items: string[] = [];
      while (i < lines.length) {
        const next = lines[i];
        if (!next) break;
        const itemMatch = next.match(/^\s+-\s+(.*)$/);
        if (!itemMatch) break;
        items.push(stripQuotes(itemMatch[1] ?? ''));
        i++;
      }
      if (items.length > 0) {
        result[key] = items;
      }
      continue;
    }

    // Inline list
    if (valueRaw.startsWith('[')) {
      result[key] = parseListValue(valueRaw);
      continue;
    }

    // Boolean
    const asBool = parseBoolean(valueRaw);
    if (asBool !== undefined) {
      result[key] = asBool;
      continue;
    }

    result[key] = stripQuotes(valueRaw);
  }

  return result;
}

/**
 * Normalise parsed frontmatter into the strong Frontmatter type with defaults
 * for missing optional fields. Required fields fall back gracefully to avoid
 * crashes on malformed content.
 */
export function normaliseFrontmatter(
  parsed: Record<string, unknown>,
  slugFallback: string,
): Frontmatter {
  const asString = (value: unknown, fallback: string): string =>
    typeof value === 'string' && value.length > 0 ? value : fallback;

  const tagsRaw = parsed['tags'];
  const tags: string[] = Array.isArray(tagsRaw)
    ? tagsRaw.filter((t): t is string => typeof t === 'string')
    : typeof tagsRaw === 'string'
    ? [tagsRaw]
    : [];

  const featuredRaw = parsed['featured'];
  const featured = typeof featuredRaw === 'boolean' ? featuredRaw : undefined;

  const fm: Frontmatter = {
    title: asString(parsed['title'], slugFallback),
    description: asString(parsed['description'], ''),
    date: asString(parsed['date'], new Date().toISOString().slice(0, 10)),
    tags,
  };

  const author = parsed['author'];
  if (typeof author === 'string') fm.author = author;
  const cover = parsed['cover'];
  if (typeof cover === 'string') fm.cover = cover;
  const category = parsed['category'];
  if (typeof category === 'string') fm.category = category;
  if (featured !== undefined) fm.featured = featured;

  return fm;
}

// ---------------------------------------------------------------------------
// Heading extraction for TOC
// ---------------------------------------------------------------------------

// Match markdown headings. We skip headings inside fenced code blocks by tracking state.
// Depth 2-3 is what actually shows in the TOC (h1 is the post title itself).
const HEADING_RE = /^(#{1,6})\s+(.+?)\s*$/;
const FENCE_RE = /^(```|~~~)/;

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[`*_~]/g, '') // strip markdown inline marks
    .replace(/[^\w\s-]/g, '') // strip punctuation
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export function extractHeadings(body: string, minDepth = 2, maxDepth = 3): Heading[] {
  const headings: Heading[] = [];
  const lines = body.split(/\r?\n/);
  let inFence = false;

  for (const line of lines) {
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = line.match(HEADING_RE);
    if (!match || !match[1] || !match[2]) continue;

    const depth = match[1].length;
    if (depth < minDepth || depth > maxDepth) continue;

    const text = match[2].replace(/[`*_~]/g, '').trim();
    if (!text) continue;

    headings.push({ depth, text, slug: slugifyHeading(text) });
  }

  return headings;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Lightweight parse — frontmatter + reading-time only. Use for list views
 * where compiling the full MDX AST for every post would be wasteful.
 */
export function parsePostMeta(
  source: string,
  slug: string,
): { frontmatter: Frontmatter; readingTime: { text: string; minutes: number } } {
  const { frontmatter: fmRaw, body } = splitFrontmatter(source);
  const parsed = parseFrontmatter(fmRaw);
  const frontmatter = normaliseFrontmatter(parsed, slug);
  const stats = readingTimePkg(body);
  return {
    frontmatter,
    readingTime: { text: stats.text, minutes: stats.minutes },
  };
}

/**
 * Full compilation — use for the individual post page. Renders MDX to React,
 * applies syntax highlighting, extracts headings for TOC, computes reading time.
 */
export async function compilePost(source: string, slug: string): Promise<CompiledPost> {
  const { frontmatter: fmRaw, body } = splitFrontmatter(source);
  const parsed = parseFrontmatter(fmRaw);
  const frontmatter = normaliseFrontmatter(parsed, slug);
  const stats = readingTimePkg(body);
  const headings = extractHeadings(body);

  const { content } = await compileMDX({
    source: body,
    options: {
      parseFrontmatter: false,
      mdxOptions: {
        remarkPlugins: [remarkGfm],
        rehypePlugins: [
          rehypeSlug,
          [
            rehypeAutolinkHeadings,
            {
              behavior: 'append',
              properties: {
                className: ['heading-anchor'],
                'aria-label': 'Link to section',
              },
              content: {
                type: 'element',
                tagName: 'span',
                properties: { className: ['heading-anchor-symbol'], 'aria-hidden': 'true' },
                children: [{ type: 'text', value: '#' }],
              },
            },
          ],
          [rehypePrettyCode, prettyCodeOptions],
        ],
      },
    },
  });

  return {
    content,
    frontmatter,
    readingTime: {
      text: stats.text,
      minutes: stats.minutes,
      words: stats.words,
    },
    headings,
    body,
  };
}
