'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ChevronDown, FileCode, Minus, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Finding } from '@rulepack/db';
import { cn } from '@/lib/cn';
import {
  CATEGORY_LABELS,
  SEVERITY_META,
  slugifyFix,
} from '@/lib/fixes-data';
import type { RubricCategory } from '@rulepack/content-pipeline/rubric';

interface FindingDiffCardProps {
  finding: Finding;
  index: number;
}

export function FindingDiffCard({ finding, index }: FindingDiffCardProps) {
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const slug = useMemo(() => slugifyFix(finding.check_id, finding.title), [finding]);
  const sev = SEVERITY_META[finding.severity];
  const cat = finding.category as RubricCategory;
  const catLabel = CATEGORY_LABELS[cat] ?? finding.category;
  const filePath = buildFilePath(finding);
  const diffLines = useMemo(
    () => (finding.fix_code_diff ? parseDiff(finding.fix_code_diff) : null),
    [finding.fix_code_diff],
  );
  const hasFix = Boolean(finding.fix_code_diff || finding.fix_suggestion);

  return (
    <motion.article
      initial={reduce ? false : { opacity: 0, y: 16 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{
        duration: 0.45,
        delay: reduce ? 0 : index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-background/40 backdrop-blur transition-colors',
        sev.bg,
        'hover:border-foreground/30',
      )}
    >
      {/* Accent stripe — pulls from the `severity-*` Tailwind tokens so palette
          tweaks live in `tailwind.config.ts`, not inline hex. */}
      <span
        aria-hidden
        className={cn('absolute inset-y-0 left-0 w-1', STRIPE_CLASS[finding.severity])}
      />

      <div className="p-5 sm:p-6">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <SeverityChip severity={finding.severity} />
            <CategoryChip label={catLabel} />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              #{index + 1}
            </span>
          </div>
          <a
            href={`/fixes/${slug}`}
            className="inline-flex items-center gap-1 rounded-md border border-border/60 px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
          >
            fix guide
            <ArrowUpRight className="h-3 w-3" aria-hidden />
          </a>
        </header>

        <h3 className="mt-3 text-balance text-lg font-semibold leading-snug sm:text-xl">
          <a
            href={`/fixes/${slug}`}
            className="outline-none transition-colors hover:underline focus-visible:underline"
          >
            {finding.title}
          </a>
        </h3>

        {finding.fix_suggestion && !expanded && (
          <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
            {finding.fix_suggestion}
          </p>
        )}

        {filePath && (
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-border/50 bg-muted/40 px-2 py-1 font-mono text-[11px] text-muted-foreground">
            <FileCode className="h-3.5 w-3.5" aria-hidden />
            <span>{filePath}</span>
          </div>
        )}

        {/* Evidence / diff */}
        {(finding.evidence_snippet || diffLines) && (
          <div className="mt-4 grid gap-3 overflow-hidden rounded-lg border border-border/60 sm:grid-cols-2">
            <CodeBlock
              kind="before"
              label="Before"
              content={finding.evidence_snippet ?? ''}
              empty="No evidence captured"
            />
            <CodeBlock
              kind="after"
              label={diffLines ? 'After · diff' : 'Fix'}
              content={
                diffLines
                  ? null
                  : finding.fix_suggestion ?? 'Run Pro to unlock the suggested patch.'
              }
              diff={diffLines ?? undefined}
            />
          </div>
        )}

        {/* Expandable why-it-matters */}
        {hasFix && finding.fix_suggestion && (
          <>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={`why-${finding.id}`}
              onClick={() => setExpanded((v) => !v)}
              className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground"
            >
              <ChevronDown
                className={cn('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')}
                aria-hidden
              />
              {expanded ? 'Hide' : 'Why it matters'}
            </button>
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.div
                  id={`why-${finding.id}`}
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  animate={reduce ? undefined : { height: 'auto', opacity: 1 }}
                  exit={reduce ? undefined : { height: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    {finding.fix_suggestion}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>
    </motion.article>
  );
}

function SeverityChip({ severity }: { severity: Finding['severity'] }) {
  const meta = SEVERITY_META[severity];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider',
        meta.bg,
        meta.color,
      )}
    >
      {meta.label}
    </span>
  );
}

function CategoryChip({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-border/50 bg-background/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
      {label}
    </span>
  );
}

interface DiffLine {
  type: 'add' | 'remove' | 'context' | 'hunk';
  text: string;
}

function parseDiff(raw: string): DiffLine[] | null {
  if (!raw || !raw.trim()) return null;
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  const parsed: DiffLine[] = [];
  for (const line of lines) {
    if (line.startsWith('@@')) parsed.push({ type: 'hunk', text: line });
    else if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('diff ')) continue;
    else if (line.startsWith('+')) parsed.push({ type: 'add', text: line.slice(1) });
    else if (line.startsWith('-')) parsed.push({ type: 'remove', text: line.slice(1) });
    else parsed.push({ type: 'context', text: line.replace(/^ /, '') });
  }
  // If nothing was a +/- line, it's not a real diff — show it as plain "after"
  if (!parsed.some((l) => l.type === 'add' || l.type === 'remove')) return null;
  return parsed;
}

interface CodeBlockProps {
  kind: 'before' | 'after';
  label: string;
  content: string | null;
  empty?: string;
  diff?: DiffLine[];
}

function CodeBlock({ kind, label, content, empty, diff }: CodeBlockProps) {
  const tinted = kind === 'before' ? 'border-l-score-critical/70' : 'border-l-score-good/70';
  return (
    <div
      className={cn(
        'relative border-l-2 bg-background/60 p-3 font-mono text-[11px] leading-relaxed',
        tinted,
      )}
    >
      <div
        className={cn(
          'mb-2 inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider',
          kind === 'before' ? 'text-score-critical' : 'text-score-good',
        )}
      >
        {kind === 'before' ? (
          <Minus className="h-3 w-3" aria-hidden />
        ) : (
          <Plus className="h-3 w-3" aria-hidden />
        )}
        {label}
      </div>

      {diff ? (
        <pre className="overflow-x-auto whitespace-pre">
          {diff.map((line, i) => (
            <div
              key={i}
              className={cn(
                'px-2 -mx-2',
                line.type === 'add' && 'bg-score-good/10 text-score-good',
                line.type === 'remove' && 'bg-score-critical/10 text-score-critical line-through decoration-score-critical/50',
                line.type === 'hunk' && 'text-muted-foreground italic',
              )}
            >
              <span className="select-none opacity-50">
                {line.type === 'add' ? '+ ' : line.type === 'remove' ? '- ' : line.type === 'hunk' ? '' : '  '}
              </span>
              {line.text || ' '}
            </div>
          ))}
        </pre>
      ) : content ? (
        <pre className="max-h-44 overflow-auto whitespace-pre-wrap break-words">{content}</pre>
      ) : (
        <p className="text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}

function buildFilePath(finding: Finding): string | null {
  if (!finding.evidence_file) return null;
  const start = finding.evidence_line_start;
  const end = finding.evidence_line_end;
  if (!start) return finding.evidence_file;
  if (!end || end === start) return `${finding.evidence_file}:${start}`;
  return `${finding.evidence_file}:${start}-${end}`;
}

// Severity → Tailwind background-color class. JIT-safe because every value is
// a complete static class string.
const STRIPE_CLASS: Record<Finding['severity'], string> = {
  critical: 'bg-severity-critical',
  high: 'bg-severity-high',
  medium: 'bg-severity-medium',
  low: 'bg-severity-low',
  info: 'bg-severity-info',
};
