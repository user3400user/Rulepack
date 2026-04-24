/**
 * Single locked row used inside the locked-rest tease preview stack.
 * The richer multi-card tease with email unlock + Pro upgrade paths lives in
 * `components/result/locked-tease.tsx`.
 */
import { Lock } from 'lucide-react';
import type { Finding } from '@rulepack/db';
import { cn } from '@/lib/cn';
import { SEVERITY_META } from '@/lib/fixes-data';

interface LockedFindingCardProps {
  finding: Finding;
}

export function LockedFindingCard({ finding }: LockedFindingCardProps) {
  const meta = SEVERITY_META[finding.severity];
  return (
    <article
      className={cn(
        'flex items-center justify-between gap-4 rounded-lg border bg-background/50 p-3 backdrop-blur',
        meta.bg,
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider',
            meta.bg,
            meta.color,
          )}
        >
          {meta.label}
        </span>
        <span className="min-w-0 truncate text-sm font-medium" style={{ filter: 'blur(4px)' }}>
          {finding.title}
        </span>
      </div>
      <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        <Lock className="h-3 w-3" aria-hidden />
        locked
      </span>
    </article>
  );
}
