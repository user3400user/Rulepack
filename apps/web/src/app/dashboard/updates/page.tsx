import type { Metadata } from 'next';
import { createServiceClient, scoped } from '@rulepack/db';

export const dynamic = 'force-dynamic';
export const revalidate = 600;

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

export const metadata: Metadata = {
  title: 'Updates · Rulepack',
};

interface Issue {
  issue_number: number;
  subject: string;
  preview_text: string | null;
  sent_at: string | null;
  status: string;
}

export default async function UpdatesPage() {
  const issues = await fetchIssues();

  return (
    <main className="px-6 py-10">
      <h1 className="text-2xl font-semibold">Updates</h1>
      <p className="mt-2 text-muted-foreground">
        Weekly newsletter archive. Every Sunday we surface what matters in the Claude Code ecosystem
        plus Rulepack library updates.
      </p>

      {issues.length === 0 ? (
        <div className="mt-8 rounded-lg border border-border bg-muted/30 p-8 text-center">
          <p className="text-sm text-muted-foreground">
            No issues yet. First one ships at launch (July 2026).
          </p>
        </div>
      ) : (
        <ul className="mt-8 divide-y divide-border rounded-lg border border-border">
          {issues.map((issue) => (
            <li key={issue.issue_number} className="flex items-start justify-between gap-4 px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  #{issue.issue_number} — {issue.subject}
                </p>
                {issue.preview_text && (
                  <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                    {issue.preview_text}
                  </p>
                )}
              </div>
              <time className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                {issue.sent_at ? new Date(issue.sent_at).toLocaleDateString() : issue.status}
              </time>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

async function fetchIssues(): Promise<Issue[]> {
  if (!BRAND_ID) return [];
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('newsletter_issues')
    .select('issue_number, subject, preview_text, sent_at, status')
    .eq('status', 'sent')
    .order('issue_number', { ascending: false })
    .limit(50);

  return data ?? [];
}
