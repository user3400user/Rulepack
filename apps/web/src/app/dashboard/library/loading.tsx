export default function LibraryLoading() {
  return (
    <main className="px-6 py-10">
      <div className="mb-8 space-y-2">
        <div className="h-3 w-40 animate-pulse motion-reduce:animate-none rounded bg-muted/60" />
        <div className="h-7 w-56 animate-pulse motion-reduce:animate-none rounded bg-muted/60" />
        <div className="h-4 w-80 animate-pulse motion-reduce:animate-none rounded bg-muted/40" />
      </div>

      <div className="mb-6 h-10 w-full animate-pulse motion-reduce:animate-none rounded-md bg-muted/40" />

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <li
            key={i}
            className="h-48 animate-pulse motion-reduce:animate-none rounded-lg border border-border bg-muted/20"
            style={{ animationDelay: `${i * 40}ms` }}
            aria-hidden
          />
        ))}
      </ul>

      <p className="sr-only" aria-live="polite">
        Loading solutions…
      </p>
    </main>
  );
}
