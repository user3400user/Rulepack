import Link from 'next/link';
import { SeverityChip } from './severity-chip';
import { CategoryChip } from './category-chip';
import type { FixEntry } from '@/lib/fixes-data';

interface FixCardProps {
  fix: FixEntry;
  /** When true, omit the category chip (e.g. on category pages where it's redundant). */
  hideCategory?: boolean;
  compact?: boolean;
}

export function FixCard({ fix, hideCategory = false, compact = false }: FixCardProps) {
  return (
    <Link
      href={`/fixes/${fix.slug}`}
      className="group block rounded-lg border border-border bg-background p-4 transition-colors hover:border-foreground/40 hover:bg-muted/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-foreground/40"
    >
      <div className="flex flex-wrap items-center gap-2">
        <SeverityChip severity={fix.severity} />
        {!hideCategory && <CategoryChip category={fix.category} linkToCategory={false} />}
        <code className="font-mono text-[11px] text-muted-foreground">{fix.id}</code>
      </div>
      <h3 className="mt-2 text-[15px] font-semibold leading-snug tracking-tight group-hover:underline">
        {fix.title}
      </h3>
      {!compact && (
        <p className="mt-1 text-sm text-muted-foreground">
          {fix.description}
        </p>
      )}
    </Link>
  );
}
