import Link from 'next/link';

interface ReviewPoint {
  id: string;
  score: number;
  at: string;
  shareToken: string;
}

export function ReviewTrend({ reviews }: { reviews: ReviewPoint[] }) {
  if (reviews.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border bg-muted/10 p-8 text-center">
        <p className="text-sm text-muted-foreground">
          No reviews yet. Your score history will graph here.
        </p>
        <Link
          href="/review"
          className="mt-4 inline-flex h-9 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background transition hover:opacity-90"
        >
          Run a review
        </Link>
      </div>
    );
  }

  // Reviews come in desc order; reverse for chronological chart.
  const points = [...reviews].reverse();
  const min = Math.min(...points.map((p) => p.score));
  const max = Math.max(...points.map((p) => p.score));
  const range = Math.max(max - min, 20);
  const low = Math.max(0, min - 5);
  const high = Math.min(100, low + range + 10);
  const span = high - low;

  const width = 640;
  const height = 160;
  const padX = 16;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = points.map((p, i) => {
    const x = padX + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
    const y = padY + innerH - ((p.score - low) / span) * innerH;
    return { x, y, p };
  });

  const pathD =
    coords.length === 1
      ? `M ${coords[0]!.x},${coords[0]!.y} L ${coords[0]!.x + 0.1},${coords[0]!.y}`
      : coords
          .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)},${c.y.toFixed(1)}`)
          .join(' ');

  const latest = points[points.length - 1];
  const prev = points[points.length - 2];
  const delta = latest && prev ? latest.score - prev.score : 0;

  return (
    <div className="rounded-lg border border-border bg-background p-5">
      <div className="flex items-baseline justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            Last {points.length} {points.length === 1 ? 'review' : 'reviews'}
          </p>
          <p className="mt-1 font-mono text-2xl">
            {latest?.score ?? 0}
            <span className="text-base text-muted-foreground">/100</span>
            {prev ? (
              <span
                className={
                  delta > 0
                    ? 'ml-3 text-sm text-green-400'
                    : delta < 0
                    ? 'ml-3 text-sm text-red-400'
                    : 'ml-3 text-sm text-muted-foreground'
                }
              >
                {delta > 0 ? '+' : ''}
                {delta}
              </span>
            ) : null}
          </p>
        </div>
        <Link
          href="/dashboard/reviews"
          className="font-mono text-xs text-muted-foreground hover:underline"
        >
          All reviews →
        </Link>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="mt-4 w-full text-foreground"
        role="img"
        aria-label={`Score trend across ${points.length} reviews`}
      >
        <defs>
          <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* grid */}
        {[0, 1, 2, 3].map((i) => {
          const y = padY + (i / 3) * innerH;
          return (
            <line
              key={i}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="currentColor"
              strokeOpacity="0.08"
              strokeDasharray="2,4"
            />
          );
        })}

        {/* area */}
        {coords.length > 1 ? (
          <path
            d={`${pathD} L ${coords[coords.length - 1]!.x},${padY + innerH} L ${coords[0]!.x},${padY + innerH} Z`}
            fill="url(#scoreFill)"
          />
        ) : null}

        {/* line */}
        <path d={pathD} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {/* points */}
        {coords.map((c) => (
          <g key={c.p.id}>
            <circle cx={c.x} cy={c.y} r="4" fill="currentColor" />
            <circle cx={c.x} cy={c.y} r="8" fill="currentColor" fillOpacity="0.12" />
          </g>
        ))}
      </svg>

      <ul className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted-foreground sm:grid-cols-4">
        {coords.slice(-4).map((c) => (
          <li key={c.p.id}>
            <Link
              href={`/r/${c.p.shareToken}`}
              className="block rounded border border-border bg-muted/20 px-2 py-1.5 font-mono hover:border-foreground"
            >
              <span className="text-foreground">{c.p.score}</span>
              <span className="ml-1 text-muted-foreground">
                · {new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(new Date(c.p.at))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
