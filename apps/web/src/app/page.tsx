import type { Metadata } from 'next';
import {
  pageMetadata,
  faqSchema,
  breadcrumbSchema,
} from '@/lib/seo';
import { JsonLd } from '@/components/json-ld';
import { SiteFooter } from '@/components/site-footer';
import { LandingHeader } from '@/components/landing/site-header';
import { LandingHero } from '@/components/landing/hero';
import { HowItWorks } from '@/components/landing/how-it-works';
import { CategoriesGrid } from '@/components/landing/categories-grid';
import { ValueProps } from '@/components/landing/value-props';
import { KitsTeaser } from '@/components/landing/kits-teaser';
import { Testimonials } from '@/components/landing/testimonials';
import { LandingFaq } from '@/components/landing/faq';
import { SecondaryCta } from '@/components/landing/secondary-cta';
import { LazyMotionProvider } from '@/components/landing/lazy-motion-provider';
import { LANDING_FAQ } from '@/components/landing/faq-data';

export const metadata: Metadata = pageMetadata({
  title: 'Rulepack — Find the 10 issues in your Claude Code setup',
  description:
    'Free AI audit of your .claude/ directory. 50 checks across 8 categories. Top 3 fixes free. Curated rules, hooks, and starter kits for Claude Code.',
  path: '/',
  keywords: [
    'Claude Code',
    'Claude Code audit',
    'Claude Code setup review',
    '.claude rules',
    '.claude hooks',
    'MCP servers',
    'Anthropic',
    'AI pair programming',
    'developer tools',
    'Rulepack',
  ],
});

export default function HomePage() {
  const faqLd = faqSchema(
    LANDING_FAQ.map(({ q, a }) => ({ q, a })),
  );
  const breadcrumbLd = breadcrumbSchema([{ name: 'Home', path: '/' }]);

  return (
    <>
      <JsonLd schema={[faqLd, breadcrumbLd]} />
      <LandingHeader />

      <main id="main" className="flex flex-col">
        <LandingHero />
        <LazyMotionProvider>
          <HowItWorks />
          <CategoriesGrid />
          <ValueProps />
          <KitsTeaser />
          <Testimonials />
          <LandingFaq />
        </LazyMotionProvider>
        <SecondaryCta />
      </main>

      <SiteFooter />
    </>
  );
}
