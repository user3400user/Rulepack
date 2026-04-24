import type { Metadata } from 'next';
import { SiteFooter } from '@/components/site-footer';

export const metadata: Metadata = {
  title: "You're on the list",
  description: 'Welcome to Rulepack. We email once — at launch.',
  robots: { index: false, follow: false },
};

export default function WaitlistConfirmedPage() {
  return (
    <>
      <main className="mx-auto max-w-md px-6 py-24">
        <div className="rounded-xl border border-border p-8">
          <p className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Confirmed
          </p>
          <h1 className="mt-3 text-3xl font-semibold">You&apos;re on the list.</h1>
          <p className="mt-3 text-sm text-muted-foreground">
            We&apos;ll email once, at launch (July 2026). First 100 subscribers get 50% off Pro
            for 3 months.
          </p>

          <div className="mt-8 space-y-3">
            <p className="text-sm">While you&apos;re here:</p>
            <div className="flex flex-wrap gap-2">
              <a
                href="/review"
                className="inline-flex h-9 items-center rounded border border-border bg-background px-3 text-sm hover:bg-muted"
              >
                Run free review
              </a>
              <a
                href="/quiz"
                className="inline-flex h-9 items-center rounded border border-border bg-background px-3 text-sm hover:bg-muted"
              >
                60-sec quiz
              </a>
              <a
                href="/kits/security-baseline"
                className="inline-flex h-9 items-center rounded border border-border bg-background px-3 text-sm hover:bg-muted"
              >
                See the kit
              </a>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
