import { createServiceClient, scoped, type Uuid } from '@rulepack/db';

export type AuditActor = 'user' | 'admin' | 'system' | 'webhook' | 'cron';

export interface AuditEntry {
  brandId: Uuid;
  actorType: AuditActor;
  actorId?: string;
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Append to the audit log. Fire-and-forget from the caller's perspective — errors are
 * swallowed and logged. Never blocks the originating operation.
 */
export async function audit(entry: AuditEntry): Promise<void> {
  try {
    const supabase = createServiceClient();
    const db = scoped(supabase, entry.brandId);
    await db.from('audit_log' as never).insert({
      actor_type: entry.actorType,
      actor_id: entry.actorId ?? null,
      action: entry.action,
      target_type: entry.targetType,
      target_id: entry.targetId ?? null,
      metadata: entry.metadata ?? {},
    } as never);
  } catch (err) {
    console.error('[audit]', err);
  }
}
