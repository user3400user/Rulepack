'use client';

import { m, useReducedMotion, type Variants } from 'framer-motion';
import { type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Scroll-reveal wrapper used by below-fold landing sections.
 *
 * Uses the `m.*` primitives (not `motion.*`) so that only the feature bundle
 * loaded by the surrounding `<LazyMotionProvider>` ships — the default import
 * of `motion` would pull in drag / layout / pan and balloon the client bundle
 * by ~25 KB min+gz. The `strict` flag on `LazyMotion` enforces this at dev
 * time.
 *
 * Honors `prefers-reduced-motion`: when set, children render instantly with no
 * transform. Above-the-fold content should NOT use this — keep the hero static
 * to protect LCP.
 */

interface MotionSectionProps {
  children: ReactNode;
  className?: string;
  id?: string;
  ariaLabelledBy?: string;
  as?: 'section' | 'div' | 'article';
}

const containerVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1],
      staggerChildren: 0.06,
    },
  },
};

const containerVariantsReduced: Variants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1 },
};

export function MotionSection({
  children,
  className,
  id,
  ariaLabelledBy,
  as = 'section',
}: MotionSectionProps) {
  const shouldReduce = useReducedMotion();
  const variants = shouldReduce ? containerVariantsReduced : containerVariants;
  const viewport = { once: true, margin: '-10% 0px -10% 0px' };
  const classes = cn(className);

  if (as === 'article') {
    return (
      <m.article
        id={id}
        aria-labelledby={ariaLabelledBy}
        className={classes}
        initial="hidden"
        whileInView="visible"
        viewport={viewport}
        variants={variants}
      >
        {children}
      </m.article>
    );
  }
  if (as === 'div') {
    return (
      <m.div
        id={id}
        aria-labelledby={ariaLabelledBy}
        className={classes}
        initial="hidden"
        whileInView="visible"
        viewport={viewport}
        variants={variants}
      >
        {children}
      </m.div>
    );
  }
  return (
    <m.section
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={classes}
      initial="hidden"
      whileInView="visible"
      viewport={viewport}
      variants={variants}
    >
      {children}
    </m.section>
  );
}

export const childMotionVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.22, 1, 0.36, 1] } },
};

/** Child element that slides up within a parent MotionSection's stagger. */
export function MotionChild({
  children,
  className,
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'li' | 'article';
}) {
  const shouldReduce = useReducedMotion();
  const variants = shouldReduce ? undefined : childMotionVariants;
  const classes = cn(className);

  if (as === 'li') {
    return (
      <m.li className={classes} variants={variants}>
        {children}
      </m.li>
    );
  }
  if (as === 'article') {
    return (
      <m.article className={classes} variants={variants}>
        {children}
      </m.article>
    );
  }
  return (
    <m.div className={classes} variants={variants}>
      {children}
    </m.div>
  );
}
