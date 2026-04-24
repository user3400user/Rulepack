import { describe, it, expect } from 'vitest';
import {
  siteUrl,
  canonical,
  pageMetadata,
  articleSchema,
  productSchema,
  faqSchema,
  breadcrumbSchema,
  howToSchema,
  softwareSourceCodeSchema,
} from './seo';

// Capture the SITE_URL at runtime so assertions stay valid no matter what
// `NEXT_PUBLIC_SITE_URL` is set to at vitest-import time. The seo module
// freezes the URL at first import — these tests describe behaviour relative
// to whatever it captured, not a hardcoded host.
const ROOT = siteUrl('/');

describe('siteUrl', () => {
  it('returns base for root path', () => {
    expect(siteUrl('/')).toBe(ROOT);
  });

  it('appends leading-slash path', () => {
    expect(siteUrl('/review')).toBe(`${ROOT}/review`);
  });

  it('normalizes path without leading slash', () => {
    expect(siteUrl('pro')).toBe(`${ROOT}/pro`);
  });

  it('returns base when called without args', () => {
    expect(siteUrl()).toBe(ROOT);
  });

  it('SITE_URL captured at module load — env changes after import are no-ops (documented behaviour)', () => {
    const before = siteUrl('/');
    process.env.NEXT_PUBLIC_SITE_URL = 'https://anything.example';
    expect(siteUrl('/')).toBe(before);
  });
});

describe('canonical', () => {
  it('matches siteUrl for same path', () => {
    expect(canonical('/blog/foo')).toBe(siteUrl('/blog/foo'));
  });
});

describe('pageMetadata', () => {
  const base = pageMetadata({
    title: 'Page title',
    description: 'Short description of the page.',
    path: '/example',
  });

  it('sets title and description', () => {
    expect(base.title).toBe('Page title');
    expect(base.description).toBe('Short description of the page.');
  });

  it('sets canonical to the computed URL', () => {
    expect(base.alternates?.canonical).toBe(`${ROOT}/example`);
  });

  it('defaults to website openGraph type', () => {
    expect(base.openGraph?.type).toBe('website');
  });

  it('defaults to indexable robots', () => {
    expect(base.robots).toEqual({ index: true, follow: true });
  });

  it('noindex flag flips robots to index:false', () => {
    const noindexed = pageMetadata({
      title: 't',
      description: 'd',
      path: '/secret',
      noindex: true,
    });
    expect(noindexed.robots).toEqual({ index: false, follow: false });
  });

  it('openGraph URL mirrors canonical', () => {
    expect(base.openGraph?.url).toBe(`${ROOT}/example`);
  });

  it('propagates article-specific fields when og.type=article', () => {
    const meta = pageMetadata({
      title: 'Article',
      description: 'd',
      path: '/blog/post',
      og: {
        type: 'article',
        publishedTime: '2026-04-24T00:00:00Z',
        authors: ['Rulepack'],
      },
    });
    expect(meta.openGraph?.type).toBe('article');
    const og = meta.openGraph as { publishedTime?: string; authors?: string[] };
    expect(og.publishedTime).toBe('2026-04-24T00:00:00Z');
    expect(og.authors).toEqual(['Rulepack']);
  });

  it('uses default OG image when none provided', () => {
    const og = base.openGraph;
    expect(og?.images).toBeDefined();
    const imgs = og?.images as Array<{ url: string; width?: number; height?: number }>;
    expect(imgs[0]?.url).toMatch(/\/api\/og/);
    expect(imgs[0]?.width).toBe(1200);
    expect(imgs[0]?.height).toBe(630);
  });

  it('uses custom OG image when provided', () => {
    const meta = pageMetadata({
      title: 't',
      description: 'd',
      path: '/x',
      og: { image: '/api/og/score/abc' },
    });
    const imgs = meta.openGraph?.images as Array<{ url: string }>;
    expect(imgs[0]?.url).toBe('/api/og/score/abc');
  });

  it('sets twitter metadata with @rulepackhq handle', () => {
    expect(base.twitter?.site).toBe('@rulepackhq');
    expect(base.twitter?.creator).toBe('@rulepackhq');
    expect(base.twitter?.card).toBe('summary_large_image');
  });

  it('passes keywords through', () => {
    const meta = pageMetadata({
      title: 't',
      description: 'd',
      path: '/',
      keywords: ['claude', 'review'],
    });
    expect(meta.keywords).toEqual(['claude', 'review']);
  });
});

describe('articleSchema', () => {
  const schema = articleSchema({
    headline: 'How to fix X',
    description: 'A fix for X.',
    path: '/fixes/x',
    datePublished: '2026-04-24',
  });

  it('emits @type Article', () => {
    expect(schema['@type']).toBe('Article');
  });

  it('sets mainEntityOfPage with canonical URL', () => {
    expect(schema.mainEntityOfPage).toEqual({
      '@type': 'WebPage',
      '@id': `${ROOT}/fixes/x`,
    });
  });

  it('defaults dateModified to datePublished', () => {
    expect(schema.dateModified).toBe('2026-04-24');
  });

  it('overrides dateModified when provided', () => {
    const s = articleSchema({
      headline: 'h',
      description: 'd',
      path: '/p',
      datePublished: '2026-04-01',
      dateModified: '2026-04-24',
    });
    expect(s.dateModified).toBe('2026-04-24');
  });

  it('defaults author to Rulepack Organization', () => {
    expect(schema.author).toMatchObject({
      '@type': 'Organization',
      name: 'Rulepack',
    });
  });

  it('joins keywords with comma', () => {
    const s = articleSchema({
      headline: 'h',
      description: 'd',
      path: '/p',
      datePublished: '2026-04-24',
      keywords: ['a', 'b', 'c'],
    });
    expect(s.keywords).toBe('a, b, c');
  });
});

describe('productSchema', () => {
  const schema = productSchema({
    name: 'Security Baseline',
    description: 'Ships hardened rules.',
    path: '/kits/security-baseline',
    priceChf: 49,
  });

  it('emits @type Product with offer + CHF currency', () => {
    expect(schema['@type']).toBe('Product');
    const offer = schema.offers as { priceCurrency: string; price: string };
    expect(offer.priceCurrency).toBe('CHF');
    expect(offer.price).toBe('49.00');
  });

  it('derives SKU from path when not given', () => {
    expect(schema.sku).toBe('kits-security-baseline');
  });

  it('respects explicit SKU', () => {
    const s = productSchema({
      name: 'n',
      description: 'd',
      path: '/x',
      priceChf: 10,
      sku: 'CUSTOM-SKU',
    });
    expect(s.sku).toBe('CUSTOM-SKU');
  });

  it('omits aggregateRating unless both count + value supplied', () => {
    expect(schema.aggregateRating).toBeUndefined();
    const withRating = productSchema({
      name: 'n',
      description: 'd',
      path: '/x',
      priceChf: 10,
      reviewCount: 12,
      ratingValue: 4.6,
    });
    expect(withRating.aggregateRating).toEqual({
      '@type': 'AggregateRating',
      ratingValue: '4.6',
      reviewCount: 12,
    });
  });
});

describe('faqSchema', () => {
  const schema = faqSchema([
    { q: 'Q1', a: 'A1' },
    { q: 'Q2', a: 'A2' },
  ]);

  it('emits @type FAQPage', () => {
    expect(schema['@type']).toBe('FAQPage');
  });

  it('renders mainEntity as Question list', () => {
    const entities = schema.mainEntity as Array<{
      '@type': string;
      name: string;
      acceptedAnswer: { '@type': string; text: string };
    }>;
    expect(entities).toHaveLength(2);
    expect(entities[0]?.name).toBe('Q1');
    expect(entities[0]?.acceptedAnswer.text).toBe('A1');
  });
});

describe('breadcrumbSchema', () => {
  const schema = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Fixes', path: '/fixes' },
    { name: 'SEC-01', path: '/fixes/sec-01-foo' },
  ]);

  it('emits @type BreadcrumbList with 1-indexed positions', () => {
    expect(schema['@type']).toBe('BreadcrumbList');
    const items = schema.itemListElement as Array<{ position: number; name: string; item: string }>;
    expect(items.map((i) => i.position)).toEqual([1, 2, 3]);
    expect(items[0]?.name).toBe('Home');
    expect(items[2]?.item).toBe(`${ROOT}/fixes/sec-01-foo`);
  });
});

describe('howToSchema', () => {
  const schema = howToSchema({
    name: 'Fix it',
    description: 'Steps to fix.',
    path: '/fixes/x',
    steps: [
      { name: 'One', text: 'Do one' },
      { name: 'Two', text: 'Do two' },
    ],
  });

  it('emits @type HowTo with numbered steps', () => {
    expect(schema['@type']).toBe('HowTo');
    const steps = schema.step as Array<{ position: number; name: string; text: string }>;
    expect(steps).toHaveLength(2);
    expect(steps.map((s) => s.position)).toEqual([1, 2]);
  });
});

describe('softwareSourceCodeSchema', () => {
  const schema = softwareSourceCodeSchema({
    name: 'Example hook',
    description: 'Bash hook example.',
    programmingLanguage: 'bash',
    path: '/fixes/sec-01-foo',
  });

  it('emits @type SoftwareSourceCode', () => {
    expect(schema['@type']).toBe('SoftwareSourceCode');
    expect(schema.programmingLanguage).toBe('bash');
  });

  it('defaults codeRepository to github.com/rulepackhq', () => {
    expect(schema.codeRepository).toBe('https://github.com/rulepackhq');
  });
});
