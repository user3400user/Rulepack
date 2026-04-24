'use client';

import { LazyMotion, domAnimation } from 'framer-motion';
import { type ReactNode } from 'react';

/**
 * Top-level provider that lazy-loads ONLY the `domAnimation` feature bundle
 * (transform + opacity + whileInView, no drag / layout / pan). Paired with the
 * `strict` flag which forces every descendant to use the lazy `m.*` primitives
 * instead of the full `motion.*` bundle.
 *
 * Savings versus the default `motion.*` import: roughly 25 KB min+gz because
 * drag / layout / gestures / svg-path animation never ship.
 *
 * Mount this ONCE near the top of any tree that uses `m.*`. The landing page
 * wraps `<main>` in it; other routes that do not animate below-the-fold do
 * not need it.
 */
export function LazyMotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      {children}
    </LazyMotion>
  );
}
