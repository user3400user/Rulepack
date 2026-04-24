'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { cn } from '@/lib/cn';

type Status = 'idle' | 'success' | 'error';

export interface WaitlistFormProps {
  /** Optional funnel source — persisted on signup for segmentation. */
  source?: string;
  /** Optional UTM campaign — merges with whatever the URL already carries. */
  campaign?: string;
}

export function WaitlistForm({ source, campaign }: WaitlistFormProps = {}) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setStatus('idle');

    startTransition(async () => {
      try {
        const response = await fetch('/api/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, source, campaign }),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error ?? 'Something went wrong. Try again in a moment.');
        }

        setStatus('success');
        setEmail('');
      } catch (error) {
        setStatus('error');
        setErrorMessage(error instanceof Error ? error.message : 'Unknown error');
      }
    });
  }

  if (status === 'success') {
    return (
      <div
        role="status"
        className="flex w-full items-center gap-2 rounded-md border border-border bg-muted/50 px-4 py-3 text-sm"
      >
        <span aria-hidden className="font-mono">✓</span>
        <span>
          You&apos;re on the list. We&apos;ll email you when the review engine opens (July 2026).
        </span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-2 sm:flex-row sm:items-start"
      noValidate
    >
      <label htmlFor="email" className="sr-only">
        Email address
      </label>
      <input
        id="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@dev.work"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        disabled={isPending}
        className={cn(
          'h-11 flex-1 rounded-md border border-border bg-background px-4 font-mono text-sm',
          'placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-foreground',
          'disabled:cursor-not-allowed disabled:opacity-50',
        )}
      />
      <button
        type="submit"
        disabled={isPending || email.length < 3}
        className={cn(
          'h-11 rounded-md bg-foreground px-5 text-sm font-semibold text-background',
          'transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50',
        )}
      >
        {isPending ? 'Adding…' : 'Join the waitlist'}
      </button>
      {status === 'error' && errorMessage && (
        <p role="alert" className="text-sm text-score-critical sm:w-full">
          {errorMessage}
        </p>
      )}
    </form>
  );
}
