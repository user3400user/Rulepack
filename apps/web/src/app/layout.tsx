import type { Metadata, Viewport } from 'next';
import PlausibleProvider from 'next-plausible';
import { JsonLd, ORGANIZATION_SCHEMA, WEBSITE_SCHEMA } from '@/components/json-ld';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Rulepack — Find the 10 issues in your Claude Code setup',
    template: '%s · Rulepack',
  },
  description:
    'Free AI review of your Claude Code setup. Get top 3 fixes free, unlock the rest with Pro. Curated rules, hooks, and solutions — shipped weekly.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://rulepack.io'),
  applicationName: 'Rulepack',
  referrer: 'origin-when-cross-origin',
  authors: [{ name: 'Rulepack', url: 'https://rulepack.io' }],
  creator: 'Rulepack',
  publisher: 'Rulepack',
  category: 'technology',
  keywords: [
    'Claude Code',
    'AI pair programming',
    'Claude setup audit',
    'Anthropic',
    '.claude rules',
    'Claude Code hooks',
    'MCP servers',
    'developer tools',
  ],
  formatDetection: { email: false, address: false, telephone: false },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: 'Rulepack',
    title: 'Find the 10 issues in your Claude Code setup',
    description: 'Free AI review. Top 3 fixes free. Pro unlocks the rest.',
    images: [{ url: '/og/default.png', width: 1200, height: 630, alt: 'Rulepack — Free Claude Code setup audit' }],
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    site: '@rulepackhq',
    creator: '@rulepackhq',
    title: 'Find the 10 issues in your Claude Code setup',
    description: 'Free AI review. Top 3 fixes free. Pro unlocks the rest.',
    images: ['/og/default.png'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  alternates: { canonical: '/' },
  other: {
    'theme-color': '#0a0a0a',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {plausibleDomain && (
          <PlausibleProvider domain={plausibleDomain} taggedEvents trackOutboundLinks />
        )}
        <JsonLd schema={[ORGANIZATION_SCHEMA, WEBSITE_SCHEMA]} />
      </head>
      <body>{children}</body>
    </html>
  );
}
