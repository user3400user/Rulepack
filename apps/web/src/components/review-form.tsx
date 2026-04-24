'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { cn } from '@/lib/cn';
import { trackEvent } from '@/lib/plausible';

type Mode = 'github' | 'upload';
type Status = 'idle' | 'uploading' | 'queued' | 'running' | 'completed' | 'error';

export function ReviewForm() {
  const [mode, setMode] = useState<Mode>('github');
  const [repo, setRepo] = useState('');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [consent, setConsent] = useState(false);
  const [snippetConsent, setSnippetConsent] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    startTransition(async () => {
      try {
        trackEvent('review_start', { props: { mode } });

        let payload: Record<string, unknown>;

        if (mode === 'github') {
          payload = {
            source_type: 'github',
            repo,
            consent_content_use: consent,
            consent_snippets: snippetConsent,
          };
        } else {
          if (!uploadFile) {
            throw new Error('Pick a zip or tar.gz file to upload.');
          }
          setStatus('uploading');
          const form = new FormData();
          form.append('file', uploadFile);

          const upload = await fetch('/api/upload', { method: 'POST', body: form });
          if (!upload.ok) {
            const body = (await upload.json().catch(() => ({}))) as { error?: string };
            throw new Error(body.error ?? 'Upload failed.');
          }
          const uploadBody = (await upload.json()) as { upload_token: string };
          payload = {
            source_type: 'zip',
            upload_token: uploadBody.upload_token,
            original_filename: uploadFile.name,
            consent_content_use: consent,
            consent_snippets: snippetConsent,
          };
        }

        setStatus('queued');

        const response = await fetch('/api/review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        if (response.status === 429) {
          setStatus('error');
          setError(
            'Daily review limit reached. Try again tomorrow, or pick up a kit — includes 30 days of Pro for unlimited scans.',
          );
          return;
        }

        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? 'Something went wrong.');
        }

        const body = (await response.json()) as { review_id: string; share_token: string };
        setShareToken(body.share_token);
        setStatus('running');

        void pollStatus(body.review_id, (final) => {
          if (final === 'completed') {
            setStatus('completed');
            trackEvent('review_completed');
            window.location.href = `/r/${body.share_token}`;
          } else if (final === 'failed') {
            setStatus('error');
            setError('The review failed to complete. Please try again.');
          }
        });
      } catch (err) {
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Unknown error');
      }
    });
  }

  const busy = status === 'uploading' || status === 'queued' || status === 'running';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <fieldset className="flex gap-2" aria-label="Source">
        <ModeToggle active={mode === 'github'} onClick={() => setMode('github')}>
          GitHub URL
        </ModeToggle>
        <ModeToggle active={mode === 'upload'} onClick={() => setMode('upload')}>
          Upload zip
        </ModeToggle>
      </fieldset>

      {mode === 'github' ? (
        <div className="space-y-2">
          <label htmlFor="repo" className="text-sm font-medium">
            Public GitHub repo
          </label>
          <input
            id="repo"
            type="text"
            required
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            placeholder="owner/repo or owner/repo#branch"
            className="h-11 w-full rounded-md border border-border bg-background px-4 font-mono text-sm"
          />
          <p className="text-xs text-muted-foreground">
            We&apos;ll look in <code className="font-mono">.claude/</code> and fetch your root{' '}
            <code className="font-mono">CLAUDE.md</code>.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          <label htmlFor="file" className="text-sm font-medium">
            Zip of your <code className="font-mono text-sm">.claude/</code> directory
          </label>
          <input
            id="file"
            type="file"
            accept=".zip,.tar.gz,.tgz,application/zip,application/gzip"
            required
            onChange={(e) => setUploadFile(e.currentTarget.files?.[0] ?? null)}
            className="block w-full text-sm file:mr-4 file:h-11 file:rounded-md file:border-0 file:bg-foreground file:px-4 file:text-background"
          />
          <p className="text-xs text-muted-foreground">
            Max 5 MiB. Your code is kept 7 days, then deleted.
          </p>
        </div>
      )}

      <fieldset className="space-y-3 rounded-md border border-border bg-muted/30 p-4">
        <legend className="px-1 font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Consent (optional)
        </legend>
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-0.5"
          />
          <span>
            Let us use <strong>anonymized patterns</strong> from this review in educational content
            (videos, blog posts). No repo names. No identifiable code. Default off.
          </span>
        </label>
        {consent && (
          <label className="ml-6 flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={snippetConsent}
              onChange={(e) => setSnippetConsent(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Also allow anonymized <strong>code snippets</strong> (hardest to anonymize — opt-out
              if unsure).
            </span>
          </label>
        )}
      </fieldset>

      <button
        type="submit"
        disabled={busy || (mode === 'github' ? !repo : !uploadFile)}
        className={cn(
          'h-11 rounded-md bg-foreground px-5 text-sm font-semibold text-background',
          'hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50',
        )}
      >
        {status === 'uploading'
          ? 'Uploading…'
          : status === 'queued' || status === 'running'
          ? 'Running review…'
          : 'Run free review'}
      </button>

      {status === 'running' && (
        <p className="font-mono text-xs text-muted-foreground">
          Pass 1: inventory · Pass 2: rubric · Pass 3: ranking — usually 15-30 seconds.
        </p>
      )}

      {error && (
        <p role="alert" className="text-sm text-score-critical">
          {error}
        </p>
      )}

      {status === 'completed' && shareToken && (
        <p className="text-sm">
          Ready:{' '}
          <a className="underline" href={`/r/${shareToken}`}>
            /r/{shareToken}
          </a>
        </p>
      )}
    </form>
  );
}

function ModeToggle({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'h-9 rounded-md border px-3 font-mono text-xs transition',
        active
          ? 'border-foreground bg-foreground text-background'
          : 'border-border bg-background text-muted-foreground hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}

async function pollStatus(
  reviewId: string,
  onFinal: (status: 'completed' | 'failed') => void,
): Promise<void> {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    await new Promise((r) => setTimeout(r, 2_000));
    const response = await fetch(`/api/review/${reviewId}/status`);
    if (!response.ok) continue;
    const body = (await response.json()) as { status: string };
    if (body.status === 'completed') return onFinal('completed');
    if (body.status === 'failed') return onFinal('failed');
  }
  onFinal('failed');
}
