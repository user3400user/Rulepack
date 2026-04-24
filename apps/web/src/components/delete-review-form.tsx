'use client';

import { useState, useTransition, type FormEvent } from 'react';

export function DeleteReviewForm({ shareId }: { shareId: string }) {
  const [confirmText, setConfirmText] = useState('');
  const [status, setStatus] = useState<'idle' | 'done' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (confirmText !== 'DELETE') {
      setError("Type DELETE to confirm.");
      return;
    }

    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch(`/api/reviews/${shareId}/delete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({}),
        });
        if (!response.ok) throw new Error('Delete request failed.');
        setStatus('done');
      } catch (err) {
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Unknown error');
      }
    });
  }

  if (status === 'done') {
    return (
      <div className="rounded-md border border-border bg-muted/30 p-4 text-sm">
        ✓ Deleted. If you uploaded a zip, it&apos;s already removed. Findings and any derived content
        are gone.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label htmlFor="confirm" className="block text-sm font-medium">
        Type <span className="font-mono">DELETE</span> to confirm:
      </label>
      <input
        id="confirm"
        type="text"
        value={confirmText}
        onChange={(e) => setConfirmText(e.target.value)}
        className="h-11 w-full rounded-md border border-border bg-background px-4 font-mono text-sm"
      />

      <button
        type="submit"
        disabled={confirmText !== 'DELETE'}
        className="h-11 w-full rounded-md bg-score-critical text-sm font-semibold text-white disabled:opacity-50"
      >
        Delete forever
      </button>

      {error && (
        <p role="alert" className="text-sm text-score-critical">
          {error}
        </p>
      )}
    </form>
  );
}
