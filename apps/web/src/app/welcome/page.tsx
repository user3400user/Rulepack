import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/site-footer';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Welcome to Rulepack',
  description: 'Your kit is ready — install it in one line.',
  path: '/welcome',
  noindex: true,
});

/**
 * Post-purchase redirect target. Lemon Squeezy's success URL points here with `?order=<id>`.
 * The actual license key arrives by email (order-confirm), so this page is a celebratory
 * bridge rather than the critical path.
 */
interface PageProps {
  searchParams: Promise<{ order?: string; kit?: string }>;
}

const KIT_INFO: Record<string, { name: string; nextSteps: Array<{ title: string; hint: string }> }> = {
  'security-baseline': {
    name: 'Security Baseline',
    nextSteps: [
      { title: 'Install the kit', hint: '1 command, under a minute' },
      { title: 'Run the free review', hint: 'Confirm all 8 rules are active' },
      { title: 'Audit existing hooks', hint: 'Some of your old hooks may now need adjustment' },
    ],
  },
  'founders-os': {
    name: "Founder's OS",
    nextSteps: [
      { title: 'Install the kit', hint: '1 command, under a minute' },
      { title: 'Run /journal', hint: 'Test the workflow from your terminal' },
      { title: 'Set up the vault', hint: 'Vault generator ships with the kit — 2 minutes' },
    ],
  },
};

export default async function WelcomePage({ searchParams }: PageProps) {
  const { kit } = await searchParams;
  const kitInfo = kit ? KIT_INFO[kit] ?? { name: kit, nextSteps: [] } : null;

  return (
    <>
      <main className="mx-auto max-w-2xl px-6 py-20">
        <div className="rounded-2xl border border-green-500/30 bg-gradient-to-br from-green-500/10 to-transparent p-8 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-green-400">
            Payment confirmed
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">Welcome.</h1>
          <p className="mt-3 text-muted-foreground">
            {kitInfo
              ? `${kitInfo.name} is being prepped. The license key + install command land in your inbox in under a minute.`
              : 'Your order is being prepped. The license key + install command land in your inbox in under a minute.'}
          </p>
        </div>

        <section className="mt-10">
          <h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            What happens next
          </h2>
          <ol className="mt-4 space-y-3">
            <Step number={1}>
              <strong>Check your inbox</strong> for the confirmation email. It has the license key
              and the exact install command you&apos;ll run.
            </Step>
            <Step number={2}>
              <strong>Open a terminal in your project</strong> and paste the command. The install
              runs in under a minute and is safe to re-run.
            </Step>
            <Step number={3}>
              <strong>Run the free review</strong> at{' '}
              <Link href="/review" className="underline">
                /review
              </Link>{' '}
              to see the kit&apos;s impact — scores usually climb 20-30 points.
            </Step>
          </ol>
        </section>

        {kitInfo && kitInfo.nextSteps.length > 0 ? (
          <section className="mt-10 rounded-xl border border-border bg-muted/20 p-6">
            <h2 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Specific next steps for {kitInfo.name}
            </h2>
            <ul className="mt-4 space-y-2">
              {kitInfo.nextSteps.map((s, i) => (
                <li key={s.title} className="flex gap-3 text-sm">
                  <span className="font-mono text-xs text-muted-foreground">{i + 1}.</span>
                  <span>
                    <span className="font-medium">{s.title}</span>
                    <span className="ml-2 text-muted-foreground">— {s.hint}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section className="mt-10 rounded-xl border border-foreground/30 bg-muted/20 p-6">
          <div className="flex items-start gap-3">
            <div aria-hidden className="mt-1 h-2 w-2 rounded-full bg-foreground" />
            <div>
              <h2 className="font-semibold">30-day Pro trial activated</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Unlimited reviews with full fixes plus access to the solution library. Already on —
                no action needed. Manage or cancel anytime in one click.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href="/dashboard"
                  className="inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
                >
                  Open dashboard
                </Link>
                <Link
                  href="/dashboard/billing"
                  className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-sm transition hover:border-foreground"
                >
                  Manage Pro
                </Link>
              </div>
            </div>
          </div>
        </section>

        <p className="mt-10 text-center text-xs text-muted-foreground">
          No email? Check spam, then{' '}
          <a
            href="mailto:support@rulepack.io?subject=Order%20email%20missing"
            className="underline hover:text-foreground"
          >
            ping support@rulepack.io
          </a>
          {' '}— we usually re-send within an hour.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}

function Step({ number, children }: { number: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-4 rounded-lg border border-border bg-background p-4 text-sm">
      <span
        aria-hidden
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border font-mono text-xs"
      >
        {number}
      </span>
      <div>{children}</div>
    </li>
  );
}
