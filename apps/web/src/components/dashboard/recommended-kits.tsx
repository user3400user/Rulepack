import Link from 'next/link';

interface RecommendedKitsProps {
  hasReview: boolean;
  hasSecurityKit: boolean;
  hasFoundersKit: boolean;
}

export function RecommendedKits({
  hasReview,
  hasSecurityKit,
  hasFoundersKit,
}: RecommendedKitsProps) {
  const kits = [
    {
      slug: 'security-baseline',
      title: 'Security Baseline',
      price: 'CHF 49',
      tagline: '8 rules, 2 hooks, 3 commands. One install.',
      owned: hasSecurityKit,
      accent: 'from-red-500/10 to-transparent',
      border: 'border-red-500/30',
    },
    {
      slug: 'founders-os',
      title: "Founder's OS",
      price: 'CHF 89',
      tagline: 'Journal, note-capture, session hooks, vault.',
      owned: hasFoundersKit,
      accent: 'from-blue-500/10 to-transparent',
      border: 'border-blue-500/30',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {kits.map((kit) => (
        <article
          key={kit.slug}
          className={`relative overflow-hidden rounded-xl border bg-background p-5 transition hover:border-foreground ${kit.border} bg-gradient-to-br ${kit.accent}`}
        >
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-lg font-semibold">{kit.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{kit.tagline}</p>
            </div>
            {kit.owned ? (
              <span className="rounded-full border border-green-500/40 bg-green-500/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-green-400">
                Owned
              </span>
            ) : (
              <span className="font-mono text-sm text-muted-foreground">{kit.price}</span>
            )}
          </div>
          <div className="mt-4">
            {kit.owned ? (
              <Link
                href="/dashboard/kits"
                className="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 text-sm transition hover:border-foreground"
              >
                Re-download
              </Link>
            ) : (
              <Link
                href={`/kits/${kit.slug}`}
                className="inline-flex h-9 items-center rounded-md bg-foreground px-3 text-sm font-semibold text-background transition hover:opacity-90"
              >
                See kit
              </Link>
            )}
          </div>
        </article>
      ))}

      {!hasReview ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/10 p-5 md:col-span-2">
          <h3 className="text-sm font-semibold">Run a review first — recommendations match your findings</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Without a review, we can only suggest the two baseline kits. Once you&apos;ve scanned
            your setup, this section picks the kit that covers your biggest issues.
          </p>
          <Link
            href="/review"
            className="mt-3 inline-flex h-9 items-center rounded-md bg-foreground px-3 text-sm font-semibold text-background transition hover:opacity-90"
          >
            Run free review
          </Link>
        </div>
      ) : null}
    </div>
  );
}
