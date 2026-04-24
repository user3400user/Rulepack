'use client';

import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import { LANDING_FAQ } from './faq-data';
import { MotionSection, MotionChild } from './motion-section';

/**
 * Expandable FAQ. Uses a controlled <button> accordion pattern (not native
 * <details>) so we get:
 *  - proper aria-expanded / aria-controls semantics,
 *  - animated icon swap,
 *  - keyboard nav by default via <button>.
 *
 * JSON-LD for the FAQ schema is emitted from page.tsx (not here) using
 * LANDING_FAQ as the single source of truth.
 */

export function LandingFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <MotionSection
      id="faq"
      ariaLabelledBy="faq-heading"
      className="border-b border-border"
    >
      <div className="mx-auto max-w-3xl px-6 py-20 sm:py-24">
        <div className="mb-12 flex flex-col gap-4">
          <span className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            FAQ
          </span>
          <h2
            id="faq-heading"
            className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            Questions we get asked a lot.
          </h2>
        </div>

        <ul className="flex flex-col gap-3" role="list">
          {LANDING_FAQ.map((item, i) => {
            const isOpen = openIndex === i;
            const panelId = `faq-panel-${i}`;
            const buttonId = `faq-button-${i}`;
            return (
              <MotionChild key={item.q} as="li">
                <div className="overflow-hidden rounded-xl border border-border bg-background">
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-muted/20 focus-visible:bg-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/60 focus-visible:ring-inset"
                  >
                    <span className="text-base font-medium text-foreground">
                      {item.q}
                    </span>
                    {isOpen ? (
                      <Minus
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                    ) : (
                      <Plus
                        className="h-4 w-4 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                    )}
                  </button>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="px-5 pb-5"
                  >
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {item.a}
                    </p>
                  </div>
                </div>
              </MotionChild>
            );
          })}
        </ul>
      </div>
    </MotionSection>
  );
}
