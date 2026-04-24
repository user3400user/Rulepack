import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';

export interface RecentInstall {
  solution_id: string;
  title: string;
  installed_at: string;
}

interface RecentInstallsWidgetProps {
  installs: RecentInstall[];
  /** Total lifetime installs for this user — drives the header counter. */
  totalCount?: number;
}

/**
 * Compact summary of a user's recent installs. Designed to live in the
 * dashboard sidebar or overview page (not currently wired — shipping the
 * component so it's ready once Overview rebuilds ship).
 */
export function RecentInstallsWidget({ installs, totalCount }: RecentInstallsWidgetProps) {
  return (
    <section
      aria-labelledby="recent-installs-heading"
      className="space-y-3 rounded-lg border border-border p-4"
    >
      <header className="flex items-baseline justify-between gap-2">
        <h3
          id="recent-installs-heading"
          className="font-mono text-xs uppercase tracking-wider text-muted-foreground"
        >
          Recent installs
        </h3>
        {typeof totalCount === 'number' && (
          <span className="font-mono text-xs tabular-nums text-foreground">
            {totalCount} total
          </span>
        )}
      </header>

      {installs.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing installed yet.{' '}
          <Link href="/dashboard/library" className="underline underline-offset-2">
            Browse the library.
          </Link>
        </p>
      ) : (
        <ul className="space-y-2">
          {installs.slice(0, 5).map((i) => (
            <li key={`${i.solution_id}-${i.installed_at}`}>
              <Link
                href={`/dashboard/library/${i.solution_id}`}
                className="-mx-2 flex items-start justify-between gap-2 rounded px-2 py-1.5 hover:bg-muted/40"
              >
                <div className="flex min-w-0 items-start gap-2">
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-score-good"
                    aria-hidden
                  />
                  <span className="min-w-0 flex-1 truncate text-sm text-foreground">{i.title}</span>
                </div>
                <time className="shrink-0 font-mono text-[10px] text-muted-foreground">
                  {new Date(i.installed_at).toLocaleDateString()}
                </time>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
