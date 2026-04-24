'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { cn } from '@/lib/cn';

interface QueueAsset {
  id: string;
  format: string;
  template_id: string;
  confidence_score: number | null;
  payload: unknown;
  created_at: string;
}

type Decision = 'approve' | 'reject' | 'skip';

export function ApprovalQueue({ assets }: { assets: QueueAsset[] }) {
  const [index, setIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const [touchStart, setTouchStart] = useState<number | null>(null);

  const current = assets[index];
  const done = index >= assets.length;
  const remaining = useMemo(() => assets.length - index, [assets.length, index]);

  function decide(decision: Decision) {
    if (!current || decision === 'skip') {
      setIndex((i) => i + 1);
      return;
    }

    startTransition(async () => {
      try {
        const response = await fetch(`/api/admin/content-assets/${current.id}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ decision }),
        });
        if (!response.ok) throw new Error('Decision failed');
        setIndex((i) => i + 1);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
      }
    });
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'a' || event.key === 'ArrowRight') decide('approve');
      if (event.key === 'r' || event.key === 'ArrowLeft') decide('reject');
      if (event.key === 's' || event.key === 'ArrowDown') decide('skip');
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (done) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 p-8 text-center">
        <p className="text-sm">All done for this session. Close the tab.</p>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div
      className="space-y-4"
      onTouchStart={(e) => setTouchStart(e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        if (touchStart === null) return;
        const end = e.changedTouches[0]?.clientX ?? 0;
        const dx = end - touchStart;
        if (dx > 80) decide('approve');
        else if (dx < -80) decide('reject');
        setTouchStart(null);
      }}
    >
      <div className="font-mono text-xs text-muted-foreground">
        {index + 1} / {assets.length} · {remaining} left
      </div>

      <article className="space-y-3 rounded-lg border border-border bg-background p-5">
        <header className="flex items-center justify-between gap-2">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            {current.format}
          </span>
          <ConfidenceBadge score={current.confidence_score} />
        </header>

        <AssetPreview format={current.format} payload={current.payload} />

        <footer className="flex items-center justify-between text-xs text-muted-foreground">
          <span>template: {current.template_id}</span>
          <time dateTime={current.created_at}>
            {new Date(current.created_at).toLocaleString()}
          </time>
        </footer>
      </article>

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => decide('reject')}
          className={cn(
            'h-12 rounded-md border border-border bg-background text-sm font-semibold',
            'hover:border-score-critical hover:text-score-critical',
          )}
          aria-label="Reject"
        >
          Reject (R)
        </button>
        <button
          type="button"
          onClick={() => decide('skip')}
          className="h-12 rounded-md border border-border bg-background text-sm text-muted-foreground"
          aria-label="Skip"
        >
          Skip (S)
        </button>
        <button
          type="button"
          onClick={() => decide('approve')}
          className={cn(
            'h-12 rounded-md bg-foreground text-sm font-semibold text-background',
            'hover:opacity-90',
          )}
          aria-label="Approve"
        >
          Approve (A)
        </button>
      </div>

      {error && <p className="text-sm text-score-critical">{error}</p>}

      <p className="text-center text-xs text-muted-foreground">
        Keyboard: A = approve, R = reject, S = skip. Swipe right/left on mobile.
      </p>
    </div>
  );
}

function ConfidenceBadge({ score }: { score: number | null }) {
  if (score === null) return null;
  const label =
    score >= 0.85 ? 'high' : score >= 0.55 ? 'mid' : 'low';
  const color =
    score >= 0.85
      ? 'bg-score-good/10 text-score-good'
      : score >= 0.55
      ? 'bg-score-medium/10 text-score-medium'
      : 'bg-score-critical/10 text-score-critical';

  return (
    <span className={cn('rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider', color)}>
      {label} · {score.toFixed(2)}
    </span>
  );
}

function AssetPreview({ format, payload }: { format: string; payload: unknown }) {
  switch (format) {
    case 'og_card':
      return <OgCardPreview payload={payload as { variants?: { social?: string } }} />;
    case 'twitter_thread':
      return <ThreadPreview payload={payload as { tweets?: Array<{ text: string }> }} />;
    case 'linkedin_post':
      return <LongFormPreview payload={payload as { body?: string }} />;
    case 'blog_post':
      return <BlogPreview payload={payload as { title?: string; description?: string; mdx?: string }} />;
    case 'reddit_draft':
      return <RedditPreview payload={payload as { title?: string; body?: string; target_subreddit?: string }} />;
    default:
      return <pre className="text-xs">{JSON.stringify(payload, null, 2).slice(0, 500)}</pre>;
  }
}

function OgCardPreview({ payload }: { payload: { variants?: { social?: string } } }) {
  return (
    <div>
      {payload.variants?.social ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={payload.variants.social}
          alt="OG card preview"
          className="w-full rounded border border-border"
        />
      ) : (
        <pre className="text-xs">{JSON.stringify(payload, null, 2)}</pre>
      )}
    </div>
  );
}

function ThreadPreview({ payload }: { payload: { tweets?: Array<{ text: string }> } }) {
  return (
    <div className="space-y-2">
      {(payload.tweets ?? []).map((t, i) => (
        <div key={i} className="rounded border border-border bg-muted/30 p-2 text-sm">
          {t.text}
        </div>
      ))}
    </div>
  );
}

function LongFormPreview({ payload }: { payload: { body?: string } }) {
  return (
    <div className="max-h-64 overflow-y-auto rounded border border-border bg-muted/30 p-3 text-sm whitespace-pre-wrap">
      {payload.body ?? '(empty)'}
    </div>
  );
}

function BlogPreview({
  payload,
}: {
  payload: { title?: string; description?: string; mdx?: string };
}) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold">{payload.title ?? '(no title)'}</h3>
      {payload.description && <p className="text-sm text-muted-foreground">{payload.description}</p>}
      <pre className="max-h-48 overflow-y-auto rounded border border-border bg-muted/30 p-2 text-xs">
        {payload.mdx?.slice(0, 1500) ?? '(empty)'}
      </pre>
    </div>
  );
}

function RedditPreview({
  payload,
}: {
  payload: { title?: string; body?: string; target_subreddit?: string };
}) {
  return (
    <div className="space-y-2">
      <p className="font-mono text-xs text-muted-foreground">r/{payload.target_subreddit ?? 'ClaudeAI'}</p>
      <h3 className="font-semibold">{payload.title ?? '(no title)'}</h3>
      <div className="max-h-48 overflow-y-auto rounded border border-border bg-muted/30 p-2 text-sm whitespace-pre-wrap">
        {payload.body ?? '(empty)'}
      </div>
    </div>
  );
}
