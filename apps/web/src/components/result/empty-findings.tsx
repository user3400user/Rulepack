'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export function EmptyFindings({ score }: { score: number }) {
  const reduce = useReducedMotion();
  return (
    <motion.section
      initial={reduce ? false : { opacity: 0, y: 12 }}
      animate={reduce ? undefined : { opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-2xl border border-border bg-background/60 p-6 sm:p-8"
    >
      <div className="flex items-start gap-3">
        <span className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-score-good/30 bg-score-good/10">
          <Sparkles className="h-5 w-5 text-score-good" aria-hidden />
        </span>
        <div>
          <h2 className="text-xl font-semibold">No findings — clean setup.</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your configuration passed every check we run. That&apos;s rare (score {score}/100).
            Share it; make the rest of us look bad.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="/review"
              className="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 font-mono text-xs font-semibold uppercase tracking-wider hover:bg-muted"
            >
              Run another review
            </a>
            <a
              href="/rubric"
              className="inline-flex h-9 items-center rounded-md border border-border px-3 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground hover:bg-muted"
            >
              See the rubric
            </a>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
