interface CodeBlockProps {
  language: string;
  label?: 'before' | 'after' | 'fix' | string;
  children: string;
}

/**
 * Static, SSR-only code block. No syntax highlighting (shiki is scoped to blog).
 * Kept plain for fast build + small bundles. The `data-lang` attribute lets us
 * retrofit client-side highlighting later without re-rendering pages.
 */
export function CodeBlock({ language, label, children }: CodeBlockProps) {
  const labelTone =
    label === 'before'
      ? 'bg-red-950/40 text-red-300 border-red-900/50'
      : label === 'after' || label === 'fix'
        ? 'bg-emerald-950/40 text-emerald-300 border-emerald-900/50'
        : 'bg-muted/50 text-muted-foreground border-border';

  return (
    <figure className="overflow-hidden rounded-lg border border-border bg-muted/20">
      <figcaption className="flex items-center justify-between border-b border-border bg-muted/30 px-3 py-1.5">
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          {language}
        </span>
        {label && (
          <span
            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${labelTone}`}
          >
            {label}
          </span>
        )}
      </figcaption>
      <pre
        data-lang={language}
        tabIndex={0}
        aria-label={label ? `${label} ${language} code` : `${language} code`}
        className="overflow-x-auto px-4 py-3 font-mono text-[13px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
      >
        <code>{children}</code>
      </pre>
    </figure>
  );
}
