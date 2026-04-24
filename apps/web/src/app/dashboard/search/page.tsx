import { createServiceClient, scoped } from '@rulepack/db';

export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({ searchParams }: PageProps) {
  const { q } = await searchParams;
  const query = (q ?? '').trim();

  return (
    <main className="px-6 py-10">
      <h1 className="text-2xl font-semibold">Search the library</h1>
      <form action="/dashboard/search" method="get" className="mt-4 flex gap-2">
        <input
          name="q"
          defaultValue={query}
          placeholder="sandbox, hook, CLAUDE.md, SEC-06…"
          className="h-11 flex-1 rounded-md border border-border bg-background px-4 font-mono text-sm"
        />
        <button
          type="submit"
          className="h-11 rounded-md bg-foreground px-4 text-sm font-semibold text-background"
        >
          Search
        </button>
      </form>

      {query.length >= 2 && (
        <section className="mt-10">
          <SearchResults query={query} />
        </section>
      )}
    </main>
  );
}

async function SearchResults({ query }: { query: string }) {
  if (!BRAND_ID) return <p className="text-sm text-muted-foreground">Brand misconfigured.</p>;

  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('solutions')
    .select('id, title, category, addresses_checks')
    .eq('is_active', true);

  const needle = query.toLowerCase();
  const matches = (data ?? []).filter((s) => {
    if (s.id.toLowerCase().includes(needle)) return true;
    if (s.title.toLowerCase().includes(needle)) return true;
    if (s.category.toLowerCase().includes(needle)) return true;
    if (s.addresses_checks.some((c) => c.toLowerCase().includes(needle))) return true;
    return false;
  });

  if (matches.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Nothing matched <strong>{query}</strong>. Try a check ID (e.g. <code>SEC-06</code>) or
        category (<code>security</code>, <code>hooks</code>).
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-border">
      {matches.map((s) => (
        <li key={s.id} className="px-4 py-3">
          <a href={`/dashboard/library/${s.id}`} className="block hover:bg-muted/50">
            <p className="font-semibold">{s.title}</p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">
              {s.id} · {s.category} · addresses {s.addresses_checks.slice(0, 3).join(', ')}
            </p>
          </a>
        </li>
      ))}
    </ul>
  );
}
