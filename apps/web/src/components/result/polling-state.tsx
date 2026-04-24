'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface PollingStateProps {
  reviewId: string;
  initialStatus: 'pending' | 'running';
  shareToken: string;
}

interface StatusPayload {
  review_id: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  score: number | null;
  failed_reason: string | null;
  share_url: string | null;
}

export function PollingState({ reviewId, initialStatus, shareToken }: PollingStateProps) {
  const reduce = useReducedMotion();
  const [status, setStatus] = useState<StatusPayload['status']>(initialStatus);
  const [elapsed, setElapsed] = useState(0);
  const cancelled = useRef(false);

  useEffect(() => {
    cancelled.current = false;
    const t0 = Date.now();
    const tick = window.setInterval(() => setElapsed(Math.round((Date.now() - t0) / 1000)), 1_000);

    async function poll() {
      while (!cancelled.current) {
        try {
          const res = await fetch(`/api/review/${reviewId}/status`, { cache: 'no-store' });
          if (res.ok) {
            const data = (await res.json()) as StatusPayload;
            setStatus(data.status);
            if (data.status === 'completed') {
              window.location.href = `/r/${shareToken}`;
              return;
            }
            if (data.status === 'failed') return;
          }
        } catch {
          // swallow — retry on next tick
        }
        await new Promise((r) => setTimeout(r, 3_500));
      }
    }
    void poll();

    return () => {
      cancelled.current = true;
      window.clearInterval(tick);
    };
  }, [reviewId, shareToken]);

  if (status === 'failed') {
    return (
      <section className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-2xl font-semibold">Review failed</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Something went wrong on our end. Try running a new review.
        </p>
        <a
          href="/review"
          className="mt-6 inline-flex h-10 items-center rounded-md bg-foreground px-4 font-mono text-xs font-semibold uppercase tracking-wider text-background hover:opacity-90"
        >
          Run another review
        </a>
      </section>
    );
  }

  const stage =
    status === 'pending' ? 'Queued — starting scan' : 'Analyzing your setup';

  return (
    <section className="mx-auto flex max-w-xl flex-col items-center py-16 text-center">
      <motion.div
        animate={reduce ? undefined : { rotate: 360 }}
        transition={
          reduce
            ? undefined
            : { duration: 1.6, repeat: Infinity, ease: 'linear' }
        }
        className="mb-5"
      >
        <Loader2 className="h-10 w-10 text-muted-foreground" aria-hidden />
      </motion.div>

      <h1 className="text-2xl font-semibold">{stage}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Typical scans finish in under a minute. We&apos;ll reload automatically.
      </p>

      <div
        className="mt-8 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuetext={`${stage} — ${elapsed}s elapsed`}
      >
        <motion.div
          className="h-full bg-foreground/80"
          animate={{ x: ['-100%', '100%'] }}
          transition={
            reduce
              ? undefined
              : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }
          }
        />
      </div>

      <p className="mt-3 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        {elapsed}s elapsed · status {status}
      </p>
    </section>
  );
}
