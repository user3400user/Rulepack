import Link from 'next/link';
import type { Solution } from '@rulepack/db';
import { ArrowUpRight, Clock, Lock, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  categoryMeta,
  difficultyDotClass,
  difficultyLabel,
  estimateDurationMinutes,
} from './meta';

interface SolutionCardProps {
  solution: Solution;
  /** Optional: short reason string, shown as a highlight on the card (recommendations). */
  reason?: string;
  /** True if this user has already installed the solution (via audit_log). */
  installed?: boolean;
  /** When true, card renders in the compact "row-style" used inside dense sections. */
  compact?: boolean;
}

/**
 * Grid card for the catalog + recommendations. Server component — no state.
 *
 * We summarise the solution in 4 signals: category (accent chip), skill (dot),
 * duration (estimated), checks addressed (first 2). Everything else lives on the
 * detail page; the card is scannable in <1s.
 */
export function SolutionCard({ solution, reason, installed, compact }: SolutionCardProps) {
  const cat = categoryMeta(solution.category);
  const duration = estimateDurationMinutes(solution.category, solution.skill_level);
  const primaryChecks = solution.addresses_checks.slice(0, 2);
  const extraChecks = Math.max(0, solution.addresses_checks.length - primaryChecks.length);

  return (
    <li className="list-none">
      <Link
        href={`/dashboard/library/${solution.id}`}
        className={cn(
          'group relative flex h-full flex-col gap-4 rounded-lg border border-border bg-background p-5 transition',
          'hover:border-foreground/30 hover:bg-muted/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40',
          compact && 'p-4 gap-3',
        )}
        aria-label={`${solution.title} — ${cat.label} solution`}
      >
        {reason && (
          <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-foreground">
            <span className="h-1 w-1 rounded-full bg-foreground" aria-hidden />
            {reason}
          </p>
        )}

        <header className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider',
                cat.accent,
              )}
            >
              {cat.label}
            </span>
            {solution.is_pro_only && (
              <span className="inline-flex items-center gap-1 rounded border border-border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                <Lock className="h-2.5 w-2.5" aria-hidden />
                Pro
              </span>
            )}
            {installed && (
              <span className="inline-flex items-center gap-1 rounded border border-score-good/20 bg-score-good/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-score-good">
                <CheckCircle2 className="h-2.5 w-2.5" aria-hidden />
                Installed
              </span>
            )}
          </div>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:text-foreground"
            aria-hidden
          />
        </header>

        <div className="flex-1 space-y-2">
          <h3 className="text-base font-semibold leading-snug group-hover:text-foreground">
            {solution.title}
          </h3>
          <p className="font-mono text-xs text-muted-foreground">
            {solution.id}
          </p>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={cn('h-2 w-2 rounded-full', difficultyDotClass(solution.skill_level))}
                aria-hidden
              />
              <span className="font-mono">{difficultyLabel(solution.skill_level)}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-mono" title="Estimated install + verify time">
              <Clock className="h-3 w-3" aria-hidden />
              {duration}m
            </span>
          </div>
          {primaryChecks.length > 0 && (
            <div className="flex items-center gap-1 font-mono">
              {primaryChecks.map((c) => (
                <span key={c} className="rounded bg-muted/60 px-1.5 py-0.5 text-[10px] text-foreground/80">
                  {c}
                </span>
              ))}
              {extraChecks > 0 && (
                <span className="text-[10px] text-muted-foreground">+{extraChecks}</span>
              )}
            </div>
          )}
        </footer>
      </Link>
    </li>
  );
}
