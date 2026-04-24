/**
 * Structured data helper. Emits JSON-LD for SEO on pages that benefit from rich snippets.
 *
 * Usage:
 *   <JsonLd schema={{ "@context": "https://schema.org", "@type": "SoftwareApplication", ... }} />
 */
export function JsonLd({ schema }: { schema: Record<string, unknown> | Record<string, unknown>[] }) {
  return (
    <script
      type="application/ld+json"
      // eslint-disable-next-line react/no-danger — JSON-LD is standard
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
}

export const ORGANIZATION_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Rulepack',
  url: 'https://rulepack.io',
  logo: 'https://rulepack.io/icon-512.png',
  description: 'Free AI review of your Claude Code setup.',
  contactPoint: {
    '@type': 'ContactPoint',
    email: 'hello@rulepack.io',
    contactType: 'customer support',
  },
};

export const WEBSITE_SCHEMA = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Rulepack',
  url: 'https://rulepack.io',
  potentialAction: {
    '@type': 'SearchAction',
    target: 'https://rulepack.io/dashboard/library?q={search_term}',
    'query-input': 'required name=search_term',
  },
};

export function softwareApplicationSchema(opts: {
  name: string;
  description: string;
  price: number;
  currency?: string;
  category?: string;
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: opts.name,
    applicationCategory: opts.category ?? 'DeveloperApplication',
    operatingSystem: 'Cross-platform',
    description: opts.description,
    offers: {
      '@type': 'Offer',
      price: (opts.price / 100).toFixed(2),
      priceCurrency: opts.currency ?? 'CHF',
    },
  };
}
