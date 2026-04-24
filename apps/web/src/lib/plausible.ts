'use client';

/**
 * Plausible custom event helper.
 *
 * Plausible's provider registers `window.plausible` globally. This wraps it with
 * typed event names so we get compile-time checking on what we fire.
 *
 * Naming conventions:
 *   `<object>_<action>` — past-tense or imperative, lowercase, underscores.
 *   Keep the list short — Plausible UI is easier to reason about with <40 events.
 */

type EventName =
  // Funnel: top-of-funnel
  | 'waitlist_signup'
  | 'preorder_click'
  | 'preorder_fallback_click'
  | 'quiz_started'
  | 'quiz_completed'
  | 'quiz_submitted_email'
  | 'archetype_shared'

  // Funnel: review
  | 'review_start'
  | 'review_completed'
  | 'review_share_click_twitter'
  | 'review_share_click_linkedin'
  | 'review_share_click_reddit'
  | 'review_share_click_hn'
  | 'review_share_click_bluesky'
  | 'review_share_click_copy'
  | 'review_unlock_email'
  | 'review_delete_requested'

  // Funnel: commerce
  | 'checkout_start'
  | 'checkout_completed'
  | 'pro_subscribe_intent'
  | 'kit_page_view'

  // Funnel: library/activation
  | 'library_solution_view'
  | 'library_solution_copy'
  | 'library_solution_installed'
  | 'kit_install_copy'
  | 'kit_install_help_request'

  // Content pages
  | 'fix_page_view'
  | 'fix_page_cta_click'
  | 'blog_post_read'
  | 'blog_tag_filter';

export interface PlausibleProps {
  [key: string]: string | number | boolean;
}

interface PlausibleOptions {
  props?: PlausibleProps;
  callback?: () => void;
}

declare global {
  interface Window {
    plausible?: (event: string, options?: PlausibleOptions) => void;
  }
}

export function trackEvent(event: EventName, options?: PlausibleOptions): void {
  if (typeof window === 'undefined') return;
  window.plausible?.(event, options);
}

/**
 * Fire an event with automatic UTM enrichment. The current page's URL is inspected
 * for utm_* params and attached as props — this saves callers from passing them
 * in manually every time.
 */
export function trackEventWithUtm(event: EventName, props: PlausibleProps = {}): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  const utm: PlausibleProps = {};
  for (const [k, v] of url.searchParams.entries()) {
    if (k.startsWith('utm_') && v) utm[k] = v;
  }
  trackEvent(event, { props: { ...utm, ...props } });
}
