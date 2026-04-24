interface SectionProps {
  id: string;
  title: string;
  children: React.ReactNode;
  mono?: boolean;
}

/**
 * Shared semantic section wrapper for the /fixes/[slug] detail page.
 * Not collapsible — LCP + scroll-to-anchor are better than JS-gated content for SEO.
 */
export function DetailSection({ id, title, children, mono = true }: SectionProps) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <h2
        id={`${id}-heading`}
        className={
          mono
            ? 'font-mono text-sm uppercase tracking-wider text-muted-foreground'
            : 'text-xl font-semibold tracking-tight'
        }
      >
        {title}
      </h2>
      <div className="space-y-4 text-[15px] leading-relaxed text-foreground/90">
        {children}
      </div>
    </section>
  );
}

interface DetectionBadgeProps {
  detection: 'static' | 'llm' | 'hybrid';
}

export function DetectionBadge({ detection }: DetectionBadgeProps) {
  const meta: Record<DetectionBadgeProps['detection'], { label: string; tooltip: string; tone: string }> = {
    static: {
      label: 'Static',
      tooltip: 'Matched by a deterministic rule (regex / AST / byte-count).',
      tone: 'bg-blue-950/30 text-blue-300 border-blue-900/40',
    },
    llm: {
      label: 'LLM',
      tooltip: 'Judged by a constrained LLM pass over your files.',
      tone: 'bg-violet-950/30 text-violet-300 border-violet-900/40',
    },
    hybrid: {
      label: 'Hybrid',
      tooltip: 'Static match, then LLM re-ranks to cut false positives.',
      tone: 'bg-teal-950/30 text-teal-300 border-teal-900/40',
    },
  };
  const m = meta[detection];
  return (
    <span
      title={m.tooltip}
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${m.tone}`}
    >
      {m.label}
    </span>
  );
}
