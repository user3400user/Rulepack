import { createServiceClient, scoped } from '@rulepack/db';
import { ApprovalQueue } from '@/components/approval-queue';

export const dynamic = 'force-dynamic';

const BRAND_ID = process.env.NEXT_PUBLIC_BRAND_ID ?? '';

export default async function ApprovePage() {
  const assets = await fetchApprovalQueue();

  return (
    <main className="mx-auto max-w-xl px-4 py-6 sm:py-10">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="font-mono text-sm uppercase tracking-wider text-muted-foreground">
          Approval Queue
        </h1>
        <span className="font-mono text-sm">{assets.length} pending</span>
      </header>

      {assets.length === 0 ? (
        <div className="rounded-lg border border-border bg-muted/30 p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Queue empty. Check back after the next review finishes.
          </p>
        </div>
      ) : (
        <ApprovalQueue assets={assets} />
      )}
    </main>
  );
}

async function fetchApprovalQueue() {
  if (!BRAND_ID) return [];
  const supabase = createServiceClient();
  const db = scoped(supabase, BRAND_ID);

  const { data } = await db
    .from('content_assets')
    .select('id, format, template_id, confidence_score, payload, created_at')
    .eq('status', 'awaiting_approval')
    .order('created_at', { ascending: true })
    .limit(50);

  return data ?? [];
}
