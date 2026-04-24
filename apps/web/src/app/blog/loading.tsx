/**
 * Skeleton for the blog index while the storage fetch resolves. Matches the
 * production grid layout so there's no layout shift when data arrives.
 */
export default function BlogIndexLoading() {
  return (
    <main className="mx-auto max-w-6xl px-6 py-16" aria-busy="true" aria-label="Loading blog">
      <div className="h-4 w-12 rounded bg-muted/40" />

      <div className="mt-6 max-w-2xl space-y-3">
        <div className="h-10 w-32 animate-pulse motion-reduce:animate-none rounded bg-muted/40" />
        <div className="h-5 w-full animate-pulse motion-reduce:animate-none rounded bg-muted/30" />
        <div className="h-5 w-4/5 animate-pulse motion-reduce:animate-none rounded bg-muted/30" />
      </div>

      <div className="mt-10 flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-7 w-20 animate-pulse motion-reduce:animate-none rounded-full bg-muted/30" />
        ))}
      </div>

      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="overflow-hidden rounded-xl border border-border bg-muted/10"
            aria-hidden="true"
          >
            <div className="aspect-[16/9] w-full animate-pulse motion-reduce:animate-none bg-muted/40" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-24 animate-pulse motion-reduce:animate-none rounded bg-muted/40" />
              <div className="h-5 w-4/5 animate-pulse motion-reduce:animate-none rounded bg-muted/50" />
              <div className="h-3 w-full animate-pulse motion-reduce:animate-none rounded bg-muted/30" />
              <div className="h-3 w-3/4 animate-pulse motion-reduce:animate-none rounded bg-muted/30" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
