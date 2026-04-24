'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { cn } from '@/lib/cn';

export function MagicLinkForm() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch('/api/auth/magic-link', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? 'Could not send link.');
        }
        setSent(true);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      }
    });
  }

  if (sent) {
    return (
      <div className="rounded-md border border-border bg-muted/30 p-4 text-sm">
        ✓ Link sent. Check your inbox.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor="email" className="block text-sm font-medium">
        Email
      </label>
      <input
        id="email"
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="h-11 w-full rounded-md border border-border bg-background px-4 font-mono text-sm"
      />
      <button
        type="submit"
        className={cn(
          'h-11 w-full rounded-md bg-foreground text-sm font-semibold text-background',
          'hover:opacity-90',
        )}
      >
        Send magic link
      </button>
      {error && (
        <p role="alert" className="text-sm text-score-critical">
          {error}
        </p>
      )}
    </form>
  );
}
