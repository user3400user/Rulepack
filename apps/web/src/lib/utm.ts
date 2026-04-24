/**
 * UTM link helper for consistent attribution across surfaces.
 *
 * Every external link we control should carry UTMs so we can separate organic from paid
 * and from specific channels (email, content-video, etc).
 */

export interface UtmParams {
  source: string;
  medium: string;
  campaign?: string;
  content?: string;
  term?: string;
}

export function withUtm(baseUrl: string, utm: UtmParams): string {
  const url = new URL(baseUrl, 'https://rulepack.io');
  url.searchParams.set('utm_source', utm.source);
  url.searchParams.set('utm_medium', utm.medium);
  if (utm.campaign) url.searchParams.set('utm_campaign', utm.campaign);
  if (utm.content) url.searchParams.set('utm_content', utm.content);
  if (utm.term) url.searchParams.set('utm_term', utm.term);
  return url.toString();
}

export const UTM = {
  newsletter: (campaign: string): UtmParams => ({
    source: 'newsletter',
    medium: 'email',
    campaign,
  }),
  orderEmail: (): UtmParams => ({
    source: 'email',
    medium: 'transactional',
    campaign: 'order',
  }),
  video: (platform: string, videoId: string): UtmParams => ({
    source: platform,
    medium: 'video',
    content: videoId,
  }),
  blogInline: (slug: string): UtmParams => ({
    source: 'blog',
    medium: 'inline',
    content: slug,
  }),
  ogShare: (platform: string): UtmParams => ({
    source: platform,
    medium: 'social',
    campaign: 'og_share',
  }),
} as const;
