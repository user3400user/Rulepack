import { cache } from 'react';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';
import { DashboardNav } from '@/components/dashboard/dashboard-nav';

// `React.cache` de-dupes the auth call across the dashboard render tree. Note:
// child pages (overview, library, kits, billing, settings, reviews, ...) still
// create their own server-clients today; extracting a shared helper would touch
// many files. Caching the layout call is a no-cost baseline improvement — if
// any child component starts importing this helper later, it will dedup.
const getSessionUser = cache(async () => {
  const cookieStore = await cookies();
  const supabase = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: (name, value, options) => {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // noop in read-only contexts
      }
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/login?next=/dashboard');

  return (
    <div className="min-h-screen">
      <DashboardNav email={user.email ?? ''} />
      <div className="sm:ml-56">{children}</div>
    </div>
  );
}
