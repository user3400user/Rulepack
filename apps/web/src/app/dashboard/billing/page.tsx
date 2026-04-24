import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';

export const dynamic = 'force-dynamic';

export default async function BillingPage() {
  const user = await fetchUser();

  return (
    <main className="px-6 py-10">
      <h1 className="text-2xl font-semibold">Billing</h1>

      <section className="mt-8 rounded-lg border border-border p-6">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Pro status
        </h2>
        <p className="mt-2 font-mono text-2xl">
          {user?.pro_tier_active ? 'Active' : 'Not active'}
        </p>
        {user?.pro_tier_expires_at && (
          <p className="mt-1 text-sm text-muted-foreground">
            {user.pro_tier_active ? 'Renews on' : 'Ended on'}{' '}
            {new Date(user.pro_tier_expires_at).toLocaleDateString()}
          </p>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {user?.pro_tier_active ? (
            <a
              href="https://rulepack.lemonsqueezy.com/billing"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center rounded-md border border-border bg-background px-4 text-sm hover:bg-muted"
            >
              Manage billing
            </a>
          ) : (
            <a
              href="/pro"
              className="inline-flex h-10 items-center rounded-md bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90"
            >
              Start Pro
            </a>
          )}
        </div>
      </section>

      <section className="mt-8 rounded-lg border border-border p-6">
        <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          CLI token
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          For installing library solutions and syncing your setup. Available post-launch.
        </p>
      </section>
    </main>
  );
}

async function fetchUser() {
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
    data: { user: authUser },
  } = await supabase.auth.getUser();
  if (!authUser) return null;

  const { data } = await supabase
    .from('users')
    .select('pro_tier_active, pro_tier_expires_at')
    .eq('id', authUser.id)
    .maybeSingle();

  return data;
}
