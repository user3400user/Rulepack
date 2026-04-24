import { notFound } from 'next/navigation';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: Promise<{ id: string }>;
}

/** Shortcut: /dashboard/reviews/<id> → /r/<share_token>. */
export default async function ReviewRedirect({ params }: PageProps) {
  const { id } = await params;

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
  if (!user) notFound();

  const { data } = await supabase
    .from('reviews')
    .select('share_token')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!data) notFound();

  redirect(`/r/${data.share_token}`);
}
