import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';

export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const email = await fetchEmail();

  return (
    <main className="px-6 py-10">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <section className="mt-8 space-y-6">
        <div className="rounded-lg border border-border p-5">
          <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Account
          </h2>
          <p className="mt-2 font-mono text-sm">{email ?? '(not signed in)'}</p>
          <form action="/api/auth/signout" method="post" className="mt-4">
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-md border border-border bg-background px-3 text-sm hover:bg-muted"
            >
              Sign out
            </button>
          </form>
        </div>

        <div className="rounded-lg border border-border p-5">
          <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Email preferences
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Newsletter delivery preferences ship W11. For now: all Pro subscribers receive the weekly
            "This Week in Claude Code" on Sunday. Kit-only buyers get transactional emails only.
          </p>
        </div>

        <div className="rounded-lg border border-border p-5">
          <h2 className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
            Delete account
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Email{' '}
            <a href="mailto:privacy@rulepack.io" className="underline">
              privacy@rulepack.io
            </a>{' '}
            to request account deletion. We process within 24h. Active kits keep working (they&apos;re
            yours forever), but review history and license keys are wiped.
          </p>
        </div>
      </section>
    </main>
  );
}

async function fetchEmail() {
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
  const { data: { user } } = await supabase.auth.getUser();
  return user?.email ?? null;
}
