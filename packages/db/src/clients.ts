import { createBrowserClient as _createBrowserClient, createServerClient as _createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types.js';

interface ServerContext {
  getCookie: (name: string) => string | undefined;
  setCookie: (name: string, value: string, options: Record<string, unknown>) => void;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/**
 * Browser client — auth-aware, respects RLS.
 * Use in client components that need user-scoped data.
 */
export function createBrowserClient() {
  return _createBrowserClient<Database>(
    requireEnv('NEXT_PUBLIC_SUPABASE_URL'),
    requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
  );
}

/**
 * Server client — auth-aware via cookies, respects RLS.
 * Use in route handlers and server components.
 */
export function createServerClient(ctx: ServerContext) {
  return _createServerClient<Database>(
    requireEnv('NEXT_PUBLIC_SUPABASE_URL'),
    requireEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY'),
    {
      cookies: {
        get: ctx.getCookie,
        set: ctx.setCookie,
        remove: (name, options) => ctx.setCookie(name, '', { ...options, maxAge: 0 }),
      },
    },
  );
}

/**
 * Service client — bypasses RLS. ONLY use in Inngest workers, webhooks,
 * and server-only admin operations. NEVER expose to client.
 */
export function createServiceClient() {
  const url = requireEnv('NEXT_PUBLIC_SUPABASE_URL');
  const key = requireEnv('SUPABASE_SERVICE_ROLE_KEY');

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    db: { schema: 'public' },
  });
}
