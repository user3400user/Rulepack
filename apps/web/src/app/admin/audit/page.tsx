import { createServiceClient } from '@rulepack/db';

export const dynamic = 'force-dynamic';

interface AuditRow {
  id: number;
  actor_type: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export default async function AuditPage() {
  const rows = await fetchAudit();

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Audit log</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Last 200 entries. Append-only — we don&apos;t edit history.
      </p>

      {rows.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">
          Nothing yet — as soon as the first webhook or admin action fires, it lands here.
        </p>
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="bg-muted/30 text-left font-mono text-xs uppercase tracking-wider">
              <tr>
                <th className="p-3">Time</th>
                <th className="p-3">Actor</th>
                <th className="p-3">Action</th>
                <th className="p-3">Target</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-border">
                  <td className="p-3 font-mono text-xs text-muted-foreground">
                    {new Date(row.created_at).toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-xs">
                    {row.actor_type}
                    {row.actor_id ? `:${row.actor_id.slice(0, 8)}` : ''}
                  </td>
                  <td className="p-3 font-mono text-xs">{row.action}</td>
                  <td className="p-3 font-mono text-xs">
                    {row.target_type}
                    {row.target_id ? `:${row.target_id.slice(0, 12)}…` : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}

async function fetchAudit(): Promise<AuditRow[]> {
  const supabase = createServiceClient();
  const { data } = await supabase
    .from('audit_log' as never)
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);
  return (data ?? []) as unknown as AuditRow[];
}
