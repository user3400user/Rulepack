import { describe, it, expect } from 'vitest';
import {
  splitFrontmatter,
  parseFrontmatter,
  normaliseFrontmatter,
  slugifyHeading,
  extractHeadings,
  parsePostMeta,
} from './mdx';

const SAMPLE = `---
title: "Hello World"
description: "A first post."
date: "2026-04-24"
tags: ["test", "first"]
featured: true
category: patterns
---

# Intro

Some body text.

## Step 1
Details.

## Step 2
More details.

### Nested

Not in the TOC.
`;

describe('splitFrontmatter', () => {
  it('separates frontmatter block from body', () => {
    const { frontmatter, body } = splitFrontmatter(SAMPLE);
    expect(frontmatter).toContain('title: "Hello World"');
    expect(body).toContain('# Intro');
    expect(body).not.toContain('title: "Hello World"');
  });

  it('returns empty frontmatter when source has none', () => {
    const { frontmatter, body } = splitFrontmatter('# Just body\n\nHello.');
    expect(frontmatter).toBe('');
    expect(body).toContain('# Just body');
  });

  it('handles CRLF line endings', () => {
    const source = `---\r\ntitle: T\r\ndate: "2026-04-24"\r\n---\r\n\r\nHello.`;
    const { frontmatter, body } = splitFrontmatter(source);
    expect(frontmatter).toContain('title: T');
    expect(body.trim()).toBe('Hello.');
  });
});

describe('parseFrontmatter', () => {
  it('parses scalar + quoted values', () => {
    const fm = parseFrontmatter(`title: "Hello"\ndate: 2026-04-24\nfeatured: true`);
    expect(fm.title).toBe('Hello');
    expect(fm.date).toBe('2026-04-24');
    expect(fm.featured).toBe(true);
  });

  it('parses simple inline arrays', () => {
    const fm = parseFrontmatter(`tags: ["a", "b", "c"]`);
    expect(fm.tags).toEqual(['a', 'b', 'c']);
  });

  it('ignores blank lines and comments', () => {
    const fm = parseFrontmatter(`# comment\n\ntitle: Ok\n`);
    expect(fm.title).toBe('Ok');
  });
});

describe('normaliseFrontmatter', () => {
  it('produces a complete Frontmatter with sensible defaults', () => {
    const raw = parseFrontmatter(`title: T\ndate: "2026-04-24"\ndescription: D\ntags: ["a"]`);
    const fm = normaliseFrontmatter(raw, 'my-slug');
    expect(fm.title).toBe('T');
    expect(fm.description).toBe('D');
    expect(fm.date).toBe('2026-04-24');
    expect(fm.tags).toEqual(['a']);
  });

  it('falls back to slug when title is missing', () => {
    const fm = normaliseFrontmatter({}, 'my-slug');
    expect(fm.title.length).toBeGreaterThan(0);
  });

  it('coerces missing tags to empty array', () => {
    const fm = normaliseFrontmatter({ title: 't', date: '2026-04-24' }, 's');
    expect(fm.tags).toEqual([]);
  });
});

describe('slugifyHeading', () => {
  it('lowercases and hyphenates', () => {
    expect(slugifyHeading('Hello World')).toBe('hello-world');
  });

  it('strips punctuation and collapses runs', () => {
    expect(slugifyHeading('Step 1 — Do this?')).toBe('step-1-do-this');
  });

  it('handles inline code in text', () => {
    expect(slugifyHeading('Using `foo` in prod')).toBe('using-foo-in-prod');
  });
});

describe('extractHeadings', () => {
  it('pulls H2 + H3 by default', () => {
    const body = `# Intro\n\nBody\n\n## Step 1\n\n## Step 2\n\n### Nested\n\n#### Deep`;
    const headings = extractHeadings(body);
    expect(headings.map((h) => h.text)).toEqual(['Step 1', 'Step 2', 'Nested']);
    expect(headings.map((h) => h.depth)).toEqual([2, 2, 3]);
  });

  it('respects minDepth / maxDepth', () => {
    const body = `# Top\n\n## H2\n\n### H3\n\n#### H4`;
    const headings = extractHeadings(body, 3, 4);
    expect(headings.map((h) => h.depth)).toEqual([3, 4]);
  });

  it('produces slugs matching slugifyHeading', () => {
    const body = `## Step: configure\n\n### Verify "it"`;
    const headings = extractHeadings(body);
    expect(headings[0]?.slug).toBe('step-configure');
    expect(headings[1]?.slug).toBe('verify-it');
  });

  it('ignores headings inside fenced code blocks', () => {
    const body = [
      '## Real heading',
      '',
      '```md',
      '## Fake heading in code',
      '```',
      '',
      '## Another real heading',
    ].join('\n');
    const headings = extractHeadings(body);
    const texts = headings.map((h) => h.text);
    expect(texts).toContain('Real heading');
    expect(texts).toContain('Another real heading');
    // Negative assertion — if this fails, the parser regressed to regex-only.
    expect(texts).not.toContain('Fake heading in code');
  });
});

describe('parsePostMeta', () => {
  it('returns frontmatter, reading time, and body for a well-formed post', () => {
    const meta = parsePostMeta(SAMPLE, 'hello-world');
    expect(meta.frontmatter.title).toBe('Hello World');
    expect(meta.frontmatter.tags).toContain('test');
    expect(meta.frontmatter.featured).toBe(true);
    expect(meta.readingTime.minutes).toBeGreaterThan(0);
    expect(meta.body).toContain('# Intro');
  });

  it('tolerates posts without frontmatter', () => {
    const meta = parsePostMeta('# Just body\n\nHello.', 'x');
    expect(meta.frontmatter.title.length).toBeGreaterThan(0);
    expect(meta.body).toContain('# Just body');
  });

  it('tolerates empty body', () => {
    const meta = parsePostMeta('---\ntitle: T\ndate: "2026-04-24"\ndescription: D\n---\n', 's');
    expect(meta.readingTime.minutes).toBeGreaterThanOrEqual(0);
  });
});
