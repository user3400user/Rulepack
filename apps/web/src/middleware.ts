import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@rulepack/db';

const PROTECTED_PREFIXES = ['/dashboard', '/admin'];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const needsAuth = PROTECTED_PREFIXES.some((p) => pathname.startsWith(p));

  if (!needsAuth) return NextResponse.next();

  let response = NextResponse.next({ request });

  const supabase = createServerClient({
    getCookie: (name) => request.cookies.get(name)?.value,
    setCookie: (name, value, options) => {
      response.cookies.set({ name, value, ...options });
    },
  });

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Admin gate (TOTP in addition to auth — scaffolded at W11)
  if (pathname.startsWith('/admin')) {
    // For now: simple email allow-list via env
    const allow = (process.env.ADMIN_EMAIL_ALLOWLIST ?? '').split(',').map((e) => e.trim().toLowerCase());
    if (!allow.includes(user.email?.toLowerCase() ?? '')) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*'],
};
