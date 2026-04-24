import { createServiceClient, scoped } from '@rulepack/db';

export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

export default async function NewsletterAdminPage() {
  const [drafts, sent] = await fetchIssues();

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Newsletter</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Drafts are generated every Sunday 14:00 UTC. Review + send manually.
      </p>

      <section className="mt-8">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Drafts ({drafts.length})
        </h2>
        {drafts.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No drafts pending. Next build fires Sunday.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {drafts.map((issue) => (
              <li key={issue.id} className="rounded-lg border border-border p-4">
                <p className="font-semibold">
                  #{issue.issue_number} — {issue.subject}
                </p>
                <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                  {issue.preview_text}
                </p>
                <div className="mt-3 flex gap-2">
                  <a
                    href={`/admin/newsletter/${issue.id}`}
                    className="inline-flex h-8 items-center rounded border border-border bg-background px-3 text-xs hover:bg-muted"
                  >
                    Review + edit
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Sent ({sent.length})
        </h2>
        {sent.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No issues sent yet. First one ships W11.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-border rounded-lg border border-border">
            {sent.map((issue) => (
              <li key={issue.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <span className="font-mono">
                  #{issue.issue_number} — {issue.subject}
                </span>
                <time className="font-mono text-xs text-muted-foreground">
                  {issue.sent_at ? new Date(issue.sent_at).toLocaleDateString() : '—'}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

interface Issue {
  id: string;
  issue_number: number;
  subject: string;
  preview_text: string | null;
  status: string;
  sent_at: string | null;
}

async function fetchIssues(): Promise<[Issue[], Issue[]]> {
  if (!BRAND_ID) return [[], []];
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('newsletter_issues')
    .select('id, issue_number, subject, preview_text, status, sent_at')
    .order('issue_number', { ascending: false })
    .limit(50);

  const all = data ?? [];
  const drafts = all.filter((i) => i.status === 'draft');
  const sent = all.filter((i) => i.status === 'sent');
  return [drafts, sent];
}
