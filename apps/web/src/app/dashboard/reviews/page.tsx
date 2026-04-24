import Link from 'next/link';
import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';

export const dynamic = 'force-dynamic';

interface ReviewRow {
  id: string;
  source_ref: string;
  status: string;
  score: number | null;
  created_at: string;
  share_token: string;
}

export default async function ReviewsPage() {
  const reviews = await fetchReviews();

  return (
    <main className="px-6 py-10">
      <h1 className="text-2xl font-semibold">Review history</h1>
      <p className="mt-2 text-muted-foreground">
        Every scan you&apos;ve run, with its score over time.
      </p>

      {reviews.length === 0 ? (
        <div className="mt-8 rounded-lg border border-border bg-muted/30 p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Nothing yet.{' '}
            <Link href="/review" className="underline hover:text-foreground">
              Run your first review.
            </Link>
          </p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-border rounded-lg border border-border">
          {reviews.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                {r.status === 'completed' ? (
                  <Link
                    href={`/r/${r.share_token}`}
                    className="block truncate font-mono text-sm hover:underline"
                  >
                    {r.source_ref}
                  </Link>
                ) : (
                  <span className="block truncate font-mono text-sm text-muted-foreground">
                    {r.source_ref}
                  </span>
                )}
                <time className="font-mono text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString()}
                </time>
              </div>
              <div className="flex items-center gap-3">
                <ScoreBadge score={r.score} status={r.status} />
                <StatusBadge status={r.status} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

function ScoreBadge({ score, status }: { score: number | null; status: string }) {
  if (status !== 'completed' || score === null)
    return <span className="font-mono text-sm text-muted-foreground">—</span>;

  return <span className="font-mono text-lg font-bold tabular-nums">{score}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const color =
    status === 'completed'
      ? 'bg-score-good/10 text-score-good'
      : status === 'failed'
      ? 'bg-score-critical/10 text-score-critical'
      : 'bg-muted text-muted-foreground';

  return (
    <span
      className={`rounded px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${color}`}
    >
      {status}
    </span>
  );
}

async function fetchReviews(): Promise<ReviewRow[]> {
  const cookieStore = await cookies();
  const supabase = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: (name, value, options) => {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // noop
      }
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return [];

  const { data } = await supabase
    .from('reviews')
    .select('id, source_ref, status, score, created_at, share_token')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  return data ?? [];
}
