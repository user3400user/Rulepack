'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const w = window as unknown as { Sentry?: { captureException: (e: unknown) => void } };
        w.Sentry?.captureException(error);
      }
    } catch {
      // no-op
    }
    // eslint-disable-next-line no-console
    console.error('[app-error]', error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-8 px-6 py-16">
      <div>
        <p className="font-mono text-sm uppercase tracking-widest text-muted-foreground">
          Something broke
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">
          That&apos;s on us.
        </h1>
        <p className="mt-3 text-muted-foreground">
          We&apos;ve logged the error. If retrying doesn&apos;t help, email{' '}
          <a href="mailto:support@rulepack.io" className="underline hover:text-foreground">
            support@rulepack.io
          </a>{' '}
          with the reference below.
        </p>
      </div>

      {error.digest ? (
        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            Reference ID
          </p>
          <p className="mt-1 font-mono text-sm">{error.digest}</p>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
        >
          Try again
        </button>
        <a
          href="/"
          className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-sm transition hover:border-foreground"
        >
          Back to home
        </a>
      </div>
    </main>
  );
}
