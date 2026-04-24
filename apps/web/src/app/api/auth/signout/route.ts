import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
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

  await supabase.auth.signOut();

  return NextResponse.redirect(new URL('/', request.url));
}
