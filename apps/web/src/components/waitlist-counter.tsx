import { createServiceClient, scoped } from '@rulepack/db';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

/**
 * Social-proof counter shown on landing + /pro pages.
 * Hidden until 25 signups to avoid showing tiny numbers.
 */
export async function WaitlistCounter() {
  const count = await fetchCount();
  if (count < 25) return null;

  return (
    <p className="text-xs text-muted-foreground">
      <span className="font-mono font-semibold">{count.toLocaleString()}</span> developers on the list.
    </p>
  );
}

async function fetchCount(): Promise<number> {
  if (!BRAND_ID) return 0;
  try {
    const supabase = createServiceClient();
    const db = scoped(supabase, BRAND_ID);
    const { count } = await db
      .from('waitlist_signups')
      .select('*', { count: 'exact', head: true });
    return count ?? 0;
  } catch {
    return 0;
  }
}
