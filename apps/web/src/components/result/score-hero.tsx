'use client';

import { motion, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/cn';
import { isTopOnePercent, scoreMeta } from './score-utils';

interface ScoreHeroProps {
  score: number;
  totalFindings: number;
  duration: string | null;
  shortId: string;
  sourceLabel: string;
  sourceRef: string | null;
}

const RADIUS = 78;
const STROKE = 10;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ScoreHero({
  score,
  totalFindings,
  duration,
  shortId,
  sourceLabel,
  sourceRef,
}: ScoreHeroProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const meta = scoreMeta(clamped);
  const reduce = useReducedMotion();
  const top1 = isTopOnePercent(clamped);

  // Animated score counter
  const spring = useSpring(reduce ? clamped : 0, {
    stiffness: 60,
    damping: 18,
    mass: 1,
    restDelta: 0.01,
  });
  const rounded = useTransform(spring, (v) => Math.round(v));
  const [display, setDisplay] = useState(reduce ? clamped : 0);

  useEffect(() => {
    spring.set(clamped);
  }, [clamped, spring]);

  useEffect(() => {
    const unsubscribe = rounded.on('change', (v) => setDisplay(v));
    return () => unsubscribe();
  }, [rounded]);

  // Ring progress — animates alongside the number
  const progress = useTransform(spring, (v) => CIRCUMFERENCE * (1 - Math.max(0, Math.min(100, v)) / 100));

  const meta_line = useMemo(() => {
    const parts: string[] = [];
    if (sourceRef) parts.push(sourceRef);
    if (duration) parts.push(`scan ${duration}`);
    parts.push(`#${shortId}`);
    return parts.join(' · ');
  }, [sourceRef, duration, shortId]);

  return (
    <section
      aria-labelledby="review-score-heading"
      className={cn(
        'relative overflow-hidden rounded-2xl border bg-background/60 p-6 backdrop-blur sm:p-8',
        meta.borderClass,
      )}
    >
      {/* Screen-reader-only authoritative score announcement (fires once at mount) */}
      <p className="sr-only" role="status">
        Review score: {clamped} out of 100. {meta.label}. {meta.subline}
      </p>

      {/* Radial glow behind the number */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background: `radial-gradient(420px circle at 14% 30%, ${meta.hex}22, transparent 60%)`,
        }}
      />

      <div className="relative grid gap-6 sm:grid-cols-[auto,1fr] sm:items-center sm:gap-8">
        {/* Ring + number */}
        <div className="relative mx-auto h-[184px] w-[184px] shrink-0 sm:mx-0">
          <svg
            viewBox="0 0 184 184"
            width="184"
            height="184"
            className="-rotate-90"
            aria-hidden
          >
            <circle
              cx="92"
              cy="92"
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
              stroke="currentColor"
              className="text-border/70"
            />
            <motion.circle
              cx="92"
              cy="92"
              r={RADIUS}
              fill="none"
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              stroke={meta.hex}
              style={{ strokeDashoffset: progress, transition: 'stroke 500ms' }}
            />
          </svg>

          <div
            className="absolute inset-0 flex flex-col items-center justify-center"
            aria-hidden
          >
            <span
              className={cn(
                'font-mono text-6xl font-bold tabular-nums leading-none',
                meta.textClass,
              )}
            >
              {display}
            </span>
            <span className="mt-1 font-mono text-xs tracking-wider text-muted-foreground">
              / 100
            </span>
          </div>
        </div>

        {/* Label + context */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-wider',
                meta.chipClass,
              )}
            >
              {meta.tier}
            </span>
            {top1 && (
              <span className="inline-flex items-center rounded-full border border-score-good/30 bg-score-good/10 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-score-good">
                top 1%
              </span>
            )}
          </div>

          <div>
            <h1
              id="review-score-heading"
              className="text-balance text-2xl font-semibold leading-tight sm:text-3xl"
            >
              <span className="sr-only">Score {clamped} of 100 — </span>
              {meta.label}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">{meta.subline}</p>
          </div>

          <dl className="mt-1 grid grid-cols-3 gap-3 text-xs sm:text-sm">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Source
              </dt>
              <dd className="mt-0.5 font-mono">{sourceLabel}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Findings
              </dt>
              <dd className="mt-0.5 font-mono tabular-nums">{totalFindings}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Rubric
              </dt>
              <dd className="mt-0.5 font-mono">v0.1 · 50 checks</dd>
            </div>
          </dl>

          <p className="font-mono text-[11px] text-muted-foreground">{meta_line}</p>
        </div>
      </div>
    </section>
  );
}
