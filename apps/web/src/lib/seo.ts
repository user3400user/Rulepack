import type { Metadata } from 'next';

/**
 * Site-wide SEO helpers. All pages should derive their metadata from `pageMetadata`
 * and any structured data from the schema builders below.
 */

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rulepack.io';
const SITE_NAME = 'Rulepack';
// Default OG renders via the generic /api/og endpoint so we never depend on a
// static file that may be missing. Callers can override `og.image` per page.
const DEFAULT_OG =
  '/api/og?title=Find%20the%2010%20issues%20in%20your%20Claude%20Code%20setup&kicker=Rulepack';

export function siteUrl(path = ''): string {
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${suffix === '/' ? '' : suffix}`;
}

export function canonical(path: string): string {
  return siteUrl(path);
}

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  og?: {
    image?: string;
    type?: 'website' | 'article';
    publishedTime?: string;
    modifiedTime?: string;
    authors?: string[];
  };
  noindex?: boolean;
  keywords?: string[];
}

export function pageMetadata(input: PageMetadataInput): Metadata {
  const url = canonical(input.path);
  const ogImage = input.og?.image ?? DEFAULT_OG;
  return {
    title: input.title,
    description: input.description,
    keywords: input.keywords,
    alternates: { canonical: url },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: SITE_NAME,
      type: input.og?.type ?? 'website',
      images: [{ url: ogImage, width: 1200, height: 630 }],
      publishedTime: input.og?.publishedTime,
      modifiedTime: input.og?.modifiedTime,
      authors: input.og?.authors,
    },
    twitter: {
      card: 'summary_large_image',
      site: '@rulepackhq',
      creator: '@rulepackhq',
      title: input.title,
      description: input.description,
      images: [ogImage],
    },
    robots: input.noindex
      ? { index: false, follow: false }
      : { index: true, follow: true },
  };
}

// ---------------------------------------------------------------------------
// JSON-LD schema builders — all return plain objects suitable for JsonLd.
// ---------------------------------------------------------------------------

export function articleSchema(opts: {
  headline: string;
  description: string;
  path: string;
  datePublished: string;
  dateModified?: string;
  authorName?: string;
  image?: string;
  keywords?: string[];
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.headline,
    description: opts.description,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonical(opts.path) },
    datePublished: opts.datePublished,
    dateModified: opts.dateModified ?? opts.datePublished,
    author: {
      '@type': 'Organization',
      name: opts.authorName ?? SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/icon-512.png` },
    },
    image: opts.image ? [canonical(opts.image)] : [canonical(DEFAULT_OG)],
    keywords: opts.keywords?.join(', '),
  };
}

export function productSchema(opts: {
  name: string;
  description: string;
  path: string;
  priceChf: number;
  image?: string;
  sku?: string;
  reviewCount?: number;
  ratingValue?: number;
}): Record<string, unknown> {
  const base: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: opts.name,
    description: opts.description,
    image: opts.image ? canonical(opts.image) : canonical(DEFAULT_OG),
    brand: { '@type': 'Brand', name: SITE_NAME },
    sku: opts.sku ?? opts.path.replace(/\//g, '-').slice(1),
    offers: {
      '@type': 'Offer',
      url: canonical(opts.path),
      priceCurrency: 'CHF',
      price: opts.priceChf.toFixed(2),
      availability: 'https://schema.org/InStock',
      seller: { '@type': 'Organization', name: SITE_NAME },
    },
  };
  if (opts.reviewCount && opts.ratingValue) {
    base['aggregateRating'] = {
      '@type': 'AggregateRating',
      ratingValue: opts.ratingValue.toFixed(1),
      reviewCount: opts.reviewCount,
    };
  }
  return base;
}

export function faqSchema(
  questions: Array<{ q: string; a: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: questions.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

export function breadcrumbSchema(
  trail: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: canonical(item.path),
    })),
  };
}

export function howToSchema(opts: {
  name: string;
  description: string;
  path: string;
  steps: Array<{ name: string; text: string }>;
  totalTime?: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: opts.name,
    description: opts.description,
    mainEntityOfPage: canonical(opts.path),
    totalTime: opts.totalTime,
    step: opts.steps.map((step, idx) => ({
      '@type': 'HowToStep',
      position: idx + 1,
      name: step.name,
      text: step.text,
    })),
  };
}

export function softwareSourceCodeSchema(opts: {
  name: string;
  description: string;
  programmingLanguage: string;
  codeRepository?: string;
  path: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: opts.name,
    description: opts.description,
    programmingLanguage: opts.programmingLanguage,
    codeRepository: opts.codeRepository ?? `https://github.com/rulepackhq`,
    url: canonical(opts.path),
  };
}
