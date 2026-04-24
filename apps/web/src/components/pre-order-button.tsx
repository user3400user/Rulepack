'use client';

import { cn } from '@/lib/cn';
import { trackEvent } from '@/lib/plausible';

/**
 * Pre-order CTA for the Security Baseline Kit (Phase 0 validation).
 *
 * MVP: links to a Stripe Payment Link set via NEXT_PUBLIC_PREORDER_URL. If unset,
 * fall back to the waitlist (pre-order CTA should never 404).
 */
export function PreOrderButton() {
  const preorderUrl = process.env.NEXT_PUBLIC_PREORDER_URL ?? '#waitlist';
  const hasLink = preorderUrl.startsWith('http');

  return (
    <a
      href={preorderUrl}
      target={hasLink ? '_blank' : undefined}
      rel={hasLink ? 'noopener noreferrer' : undefined}
      onClick={() => trackEvent(hasLink ? 'preorder_click' : 'preorder_fallback_click')}
      className={cn(
        'inline-flex h-10 items-center justify-center rounded-md border border-foreground bg-transparent px-4 text-sm font-semibold',
        'transition hover:bg-foreground hover:text-background',
      )}
    >
      {hasLink ? 'Pre-order — CHF 49' : 'Notify me when pre-orders open'}
    </a>
  );
}
