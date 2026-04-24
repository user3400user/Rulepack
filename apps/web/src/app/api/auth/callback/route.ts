import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createServerClient } from '@rulepack/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Handles the Supabase magic-link callback.
 * Exchanges the `code` for a session, then redirects to `next` (default `/dashboard`).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';

  if (!code) {
    return NextResponse.redirect(new URL('/login?error=missing_code', request.url));
  }

  const cookieStore = await cookies();
  const supabase = createServerClient({
    getCookie: (name) => cookieStore.get(name)?.value,
    setCookie: (name, value, options) => {
      try {
        cookieStore.set(name, value, options);
      } catch {
        // noop in read-only
      }
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    console.error('[auth-callback:error]', error);
    return NextResponse.redirect(new URL('/login?error=invalid_code', request.url));
  }

  return NextResponse.redirect(new URL(next, request.url));
}
