'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Lock, Mail, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { Finding } from '@rulepack/db';
import { cn } from '@/lib/cn';
import { SEVERITY_META } from '@/lib/fixes-data';
import { trackEvent } from '@/lib/plausible';

interface LockedTeaseProps {
  shareId: string;
  lockedFindings: Finding[];
  score: number;
}

export function LockedTease({ shareId, lockedFindings, score }: LockedTeaseProps) {
  const reduce = useReducedMotion();
  const count = lockedFindings.length;
  const preview = lockedFindings.slice(0, 4);
  const [status, setStatus] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle');
  const [email, setEmail] = useState('');
  const [errMsg, setErrMsg] = useState<string | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus('sending');
    setErrMsg(null);
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          email,
          source: 'review_unlock',
          utm_source: 'result_page',
          utm_medium: 'unlock_form',
          utm_campaign: shareId,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? 'Could not send. Try again.');
      }
      trackEvent('waitlist_signup', { props: { source: 'review_unlock', score } });
      setStatus('ok');
    } catch (err) {
      setStatus('err');
      setErrMsg(err instanceof Error ? err.message : 'Something went wrong.');
    }
  }

  if (count === 0) return null;

  return (
    <motion.section
      aria-label="Unlock remaining findings"
      initial={reduce ? false : { opacity: 0, y: 20 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl border border-border bg-background/60 backdrop-blur"
    >
      {/* Tease header */}
      <div className="flex flex-col gap-1 border-b border-border/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-muted/40">
            <Lock className="h-4 w-4 text-muted-foreground" aria-hidden />
          </span>
          <div>
            <p className="text-base font-semibold leading-snug sm:text-lg">
              {count} more {count === 1 ? 'finding' : 'findings'} waiting for you
            </p>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Top 3 fixes the critical stuff. Unlock the rest to tighten everything else.
            </p>
          </div>
        </div>
      </div>

      {/* Blurred preview stack */}
      <div className="relative grid gap-2 p-5 sm:p-6">
        {preview.map((f, i) => {
          const meta = SEVERITY_META[f.severity];
          return (
            <div
              key={f.id}
              className={cn(
                'relative flex items-center justify-between gap-3 overflow-hidden rounded-lg border p-3',
                meta.bg,
              )}
              style={{
                // Progressive fade/blur — teases what's underneath without revealing it
                filter: `blur(${i * 1.4}px)`,
                opacity: 1 - i * 0.12,
              }}
              aria-hidden={i > 0}
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={cn(
                    'inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider',
                    meta.bg,
                    meta.color,
                  )}
                >
                  {meta.label}
                </span>
                <span className="truncate text-sm font-medium">
                  {redact(f.title)}
                </span>
              </div>
              <Lock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </div>
          );
        })}

        {count > preview.length && (
          <p className="pt-1 text-center font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            +{count - preview.length} more
          </p>
        )}

        {/* Fade overlay to suggest "more below" */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-background to-transparent"
        />
      </div>

      {/* Two unlock paths */}
      <div className="grid gap-4 border-t border-border/60 p-5 sm:grid-cols-2 sm:p-6">
        {/* Email unlock */}
        <div className="flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/20 p-4">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-muted-foreground" aria-hidden />
            <h3 className="font-semibold">Email me the rest</h3>
          </div>
          <p className="text-sm text-muted-foreground">
            Drop your email — we&apos;ll send a private link with all {count + 3} findings. No spam.
          </p>
          {status === 'ok' ? (
            <div className="flex items-center gap-2 rounded-md border border-score-good/30 bg-score-good/10 p-3 text-sm text-score-good">
              <CheckCircle2 className="h-4 w-4" aria-hidden />
              Check your inbox — link on its way.
            </div>
          ) : (
            <form className="flex flex-col gap-2 sm:flex-row" onSubmit={onSubmit}>
              <label htmlFor={`unlock-email-${shareId}`} className="sr-only">
                Email address
              </label>
              <input
                id={`unlock-email-${shareId}`}
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={status === 'sending'}
                className="h-9 flex-1 rounded-md border border-border bg-background px-3 font-mono text-sm outline-none transition-colors focus-visible:border-foreground/60 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={status === 'sending'}
                className="h-9 rounded-md border border-border bg-foreground px-3 font-mono text-xs font-semibold uppercase tracking-wider text-background transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {status === 'sending' ? 'Sending…' : 'Send link'}
              </button>
            </form>
          )}
          {status === 'err' && errMsg && (
            <p className="text-xs text-score-critical" role="alert">
              {errMsg}
            </p>
          )}
        </div>

        {/* Pro upgrade */}
        <div className="relative flex flex-col gap-3 rounded-xl border border-foreground/20 bg-gradient-to-br from-foreground/5 to-transparent p-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-foreground" aria-hidden />
            <h3 className="font-semibold">Pro — CHF 29/mo</h3>
          </div>
          <ul className="space-y-1 text-sm text-muted-foreground">
            <li className="flex items-start gap-1.5">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-foreground/60" />
              Unlimited reviews + re-scans
            </li>
            <li className="flex items-start gap-1.5">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-foreground/60" />
              Every finding + full fix diffs
            </li>
            <li className="flex items-start gap-1.5">
              <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-foreground/60" />
              Private reports — no public URL
            </li>
          </ul>
          <a
            href="/pro"
            onClick={() =>
              trackEvent('pro_subscribe_intent', {
                props: { source: 'review_unlock', score },
              })
            }
            className="inline-flex h-9 items-center justify-center rounded-md bg-foreground px-3 font-mono text-xs font-semibold uppercase tracking-wider text-background transition-opacity hover:opacity-90"
          >
            Start Pro
          </a>
        </div>
      </div>
    </motion.section>
  );
}

/** Redact a finding title to hint at shape without revealing specifics. */
function redact(title: string): string {
  // Keep first word, mask most of the rest — enough to feel like there's content
  const words = title.split(/\s+/);
  if (words.length <= 2) return '••••••••';
  return [
    words[0],
    ...words.slice(1).map((w) => '•'.repeat(Math.max(3, Math.min(10, w.length)))),
  ].join(' ');
}
