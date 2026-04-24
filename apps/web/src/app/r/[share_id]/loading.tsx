/**
 * Skeleton shown while the result page's server component resolves.
 * Matches the visual shape of ScoreHero + finding cards so there's no layout jump.
 */
export default function Loading() {
  return (
    <main className="mx-auto max-w-3xl space-y-10 px-4 pb-24 pt-6 sm:space-y-14 sm:px-6 sm:pt-10">
      <div className="flex items-center justify-between">
        <div className="h-6 w-24 animate-pulse motion-reduce:animate-none rounded bg-muted" />
        <div className="h-6 w-40 animate-pulse motion-reduce:animate-none rounded bg-muted" />
      </div>

      {/* Hero skeleton */}
      <div className="rounded-2xl border border-border bg-background/60 p-6 sm:p-8">
        <div className="grid gap-6 sm:grid-cols-[auto,1fr] sm:items-center sm:gap-8">
          <div className="mx-auto h-[184px] w-[184px] shrink-0 animate-pulse motion-reduce:animate-none rounded-full bg-muted sm:mx-0" />
          <div className="space-y-3">
            <div className="h-4 w-24 animate-pulse motion-reduce:animate-none rounded bg-muted" />
            <div className="h-7 w-3/4 animate-pulse motion-reduce:animate-none rounded bg-muted" />
            <div className="h-4 w-2/3 animate-pulse motion-reduce:animate-none rounded bg-muted" />
            <div className="grid grid-cols-3 gap-3">
              <div className="h-10 animate-pulse motion-reduce:animate-none rounded bg-muted" />
              <div className="h-10 animate-pulse motion-reduce:animate-none rounded bg-muted" />
              <div className="h-10 animate-pulse motion-reduce:animate-none rounded bg-muted" />
            </div>
          </div>
        </div>
      </div>

      {/* Findings skeleton */}
      <div className="space-y-4">
        <div className="h-4 w-40 animate-pulse motion-reduce:animate-none rounded bg-muted" />
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-48 animate-pulse motion-reduce:animate-none rounded-xl border border-border bg-muted/40"
          />
        ))}
      </div>
    </main>
  );
}
