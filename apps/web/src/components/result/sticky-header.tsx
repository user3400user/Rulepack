'use client';

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { Share2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { scoreMeta } from './score-utils';

interface StickyHeaderProps {
  score: number;
}

export function StickyHeader({ score }: StickyHeaderProps) {
  const meta = scoreMeta(score);
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState(false);

  useMotionValueEvent(scrollY, 'change', (y) => {
    setVisible(y > 420);
  });

  function handleShareClick() {
    // Smooth-scroll into the share section — id set on the target <section> on the page
    const el = document.getElementById('share-row');
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ y: -40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -40, opacity: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="fixed inset-x-0 top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur"
          role="region"
          aria-label="Sticky review summary"
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
            <a
              href="/"
              className="font-mono text-sm font-bold tracking-tight"
              aria-label="Rulepack home"
            >
              rulepack
            </a>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider',
                  meta.chipClass,
                )}
                aria-label={`Score ${score} of 100`}
              >
                <span className={cn('tabular-nums', meta.textClass)}>{score}</span>
                <span className="text-muted-foreground">/ 100</span>
              </span>
              <button
                type="button"
                onClick={handleShareClick}
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 font-mono text-[11px] uppercase tracking-wider transition-colors hover:bg-muted"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden />
                Share
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
