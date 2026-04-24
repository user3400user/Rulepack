import Link from 'next/link';

export interface ActivityItem {
  id: string;
  kind: 'review' | 'install' | 'order';
  at: string;
  title: string;
  href?: string;
}

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-muted/10 p-4 text-sm text-muted-foreground">
        No activity yet. Run your first review to populate this feed.
      </div>
    );
  }

  return (
    <ol className="space-y-2">
      {items.map((item) => {
        const body = (
          <div className="flex items-start gap-3 rounded-lg border border-border bg-background p-3 transition hover:border-foreground/60">
            <KindDot kind={item.kind} />
            <div className="flex-1">
              <p className="text-sm">{item.title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{formatRelative(item.at)}</p>
            </div>
          </div>
        );
        if (item.href) {
          return (
            <li key={item.id}>
              <Link href={item.href} aria-label={item.title}>
                {body}
              </Link>
            </li>
          );
        }
        return <li key={item.id}>{body}</li>;
      })}
    </ol>
  );
}

function KindDot({ kind }: { kind: ActivityItem['kind'] }) {
  const color =
    kind === 'review' ? 'bg-blue-400' : kind === 'install' ? 'bg-green-400' : 'bg-purple-400';
  return (
    <span
      className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${color}`}
      aria-hidden
    />
  );
}

function formatRelative(iso: string): string {
  try {
    const then = new Date(iso).getTime();
    const diff = Date.now() - then;
    const minutes = Math.round(diff / 60_000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.round(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}
