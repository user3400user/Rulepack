import { createServiceClient, scoped } from '@rulepack/db';

export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

interface UserRow {
  id: string;
  email: string;
  pro_tier_active: boolean;
  pro_tier_expires_at: string | null;
  created_at: string;
}

export default async function UsersPage() {
  const users = await fetchUsers();

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold">Users</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Latest 100. Use SQL for deeper queries (this is a read-only view).
      </p>

      <div className="mt-8 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/30 text-left font-mono text-xs uppercase tracking-wider">
            <tr>
              <th className="p-3">Email</th>
              <th className="p-3">Pro</th>
              <th className="p-3">Expires</th>
              <th className="p-3">Joined</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-border">
                <td className="p-3 font-mono text-xs">{u.email}</td>
                <td className="p-3">
                  {u.pro_tier_active ? (
                    <span className="rounded bg-score-good/10 px-2 py-0.5 font-mono text-[10px] uppercase text-score-good">
                      active
                    </span>
                  ) : (
                    <span className="font-mono text-xs text-muted-foreground">—</span>
                  )}
                </td>
                <td className="p-3 font-mono text-xs text-muted-foreground">
                  {u.pro_tier_expires_at ? new Date(u.pro_tier_expires_at).toLocaleDateString() : '—'}
                </td>
                <td className="p-3 font-mono text-xs text-muted-foreground">
                  {new Date(u.created_at).toLocaleDateString()}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-sm text-muted-foreground">
                  No users yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}

async function fetchUsers(): Promise<UserRow[]> {
  if (!BRAND_ID) return [];
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('users')
    .select('id, email, pro_tier_active, pro_tier_expires_at, created_at')
    .order('created_at', { ascending: false })
    .limit(100);

  return data ?? [];
}
