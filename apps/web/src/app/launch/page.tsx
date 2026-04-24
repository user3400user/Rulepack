import type { Metadata } from 'next';
import { WaitlistForm } from '@/components/waitlist-form';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: 'Rulepack — launching July 2026',
  description:
    'Free AI review of your Claude Code setup. Curated starter kits. First 100 waitlist subscribers get 50% off Pro for 3 months.',
  robots: { index: false, follow: false },
};

/**
 * Soft-launch page. Shared via HN, PH, reddit — keeps the landing clean while we push
 * traffic with a specific campaign message. Not indexed.
 */
export default function LaunchPage() {
  return (
    <>
      <main className="mx-auto max-w-2xl px-6 py-20">
        <div className="space-y-8">
          <div>
            <span className="rounded bg-foreground px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-background">
              Launching July 2026
            </span>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight">
              Find the 10 issues in your Claude Code setup.
            </h1>
            <p className="mt-3 text-lg text-muted-foreground">
              Free AI review of your{' '}
              <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-base">.claude/</code>{' '}
              directory. Top 3 fixes free. Pro unlocks the rest.
            </p>
          </div>

          <div>
            <WaitlistForm />
            <p className="mt-3 text-sm text-muted-foreground">
              First 100 subscribers get 50% off Pro for 3 months. No promo codes to remember.
            </p>
          </div>

          <div className="rounded-lg border border-border p-6">
            <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
              Try it now (without signing up)
            </h2>
            <p className="mt-2 text-sm">
              The review engine is live. Paste a GitHub URL, get a real review in 30 seconds.
            </p>
            <a
              href="/review"
              className="mt-4 inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90"
            >
              Run a review →
            </a>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
