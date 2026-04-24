import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Uuid } from './types.js';

/**
 * Multi-tenant scope helper.
 *
 * EVERY query on brand-owned tables must go through this helper. It prevents
 * cross-brand leakage at the query layer — an additional safety net on top of RLS.
 *
 * Usage:
 *   const supabase = createServiceClient();
 *   const db = scoped(supabase, brandId);
 *
 *   const { data } = await db.from('reviews').select().eq('id', reviewId);
 *   // ↑ helper auto-adds `.eq('brand_id', brandId)`
 *
 * Design notes:
 * - The helper is intentionally narrow. It wraps `from()` only, which is the
 *   hot path. Functions/RPCs are not covered — use raw client for those and
 *   enforce scope explicitly.
 * - Tables without `brand_id` are passed through unchanged so shared tables
 *   (e.g. rate_limits) still work.
 */
const TABLES_WITH_BRAND_ID = new Set<string>([
  'users',
  'waitlist_signups',
  'reviews',
  'findings',
  'review_artifacts',
  'content_seeds',
  'content_assets',
  'publishing_jobs',
  'metrics',
  'kits',
  'solutions',
  'orders',
  'licenses',
  'quiz_sessions',
  'newsletter_issues',
]);

export function scoped(
  client: SupabaseClient<Database>,
  brandId: Uuid,
) {
  if (!brandId || brandId.length !== 36) {
    throw new Error(`scoped() called with invalid brandId: ${brandId}`);
  }

  return {
    /**
     * Scoped `from(table)`. Auto-adds `brand_id` filter on all SELECT queries,
     * auto-injects `brand_id` on all INSERT queries.
     */
    from<T extends keyof Database['public']['Tables'] & string>(table: T) {
      const query = client.from(table);

      if (!TABLES_WITH_BRAND_ID.has(table)) {
        return query;
      }

      // Return a proxy that auto-applies brand_id on common operations.
      return new Proxy(query, {
        get(target, prop: string | symbol) {
          const raw = Reflect.get(target, prop, target);

          if (prop === 'select' && typeof raw === 'function') {
            return (...args: unknown[]) => {
              const builder = (raw as (...a: unknown[]) => unknown).apply(target, args);
              return (builder as { eq: (col: string, val: unknown) => unknown }).eq(
                'brand_id',
                brandId,
              );
            };
          }

          if (prop === 'update' && typeof raw === 'function') {
            return (values: Record<string, unknown>) => {
              const builder = (raw as (v: unknown) => unknown).call(target, values);
              return (builder as { eq: (col: string, val: unknown) => unknown }).eq(
                'brand_id',
                brandId,
              );
            };
          }

          if (prop === 'delete' && typeof raw === 'function') {
            return (...args: unknown[]) => {
              const builder = (raw as (...a: unknown[]) => unknown).apply(target, args);
              return (builder as { eq: (col: string, val: unknown) => unknown }).eq(
                'brand_id',
                brandId,
              );
            };
          }

          if (prop === 'insert' && typeof raw === 'function') {
            return (values: Record<string, unknown> | Record<string, unknown>[]) => {
              const withBrand = Array.isArray(values)
                ? values.map((v) => ({ ...v, brand_id: brandId }))
                : { ...values, brand_id: brandId };
              return (raw as (v: unknown) => unknown).call(target, withBrand);
            };
          }

          if (prop === 'upsert' && typeof raw === 'function') {
            return (
              values: Record<string, unknown> | Record<string, unknown>[],
              options?: unknown,
            ) => {
              const withBrand = Array.isArray(values)
                ? values.map((v) => ({ ...v, brand_id: brandId }))
                : { ...values, brand_id: brandId };
              return (raw as (v: unknown, o?: unknown) => unknown).call(
                target,
                withBrand,
                options,
              );
            };
          }

          return raw;
        },
      }) as unknown as typeof query;
    },

    /** Raw client access for RPCs / storage. Scope must be enforced by caller. */
    raw: client,

    brandId,
  };
}

export type ScopedClient = ReturnType<typeof scoped>;
