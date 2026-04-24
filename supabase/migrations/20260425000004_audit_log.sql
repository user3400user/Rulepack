-- Audit log. Append-only record of important actions for compliance + debugging.
-- Populated by: webhook handlers, admin actions, account changes, deletions, refunds.

create table audit_log (
  id bigserial primary key,
  brand_id uuid not null references brands(id) on delete restrict,
  actor_type text not null check (actor_type in ('user', 'admin', 'system', 'webhook', 'cron')),
  actor_id text,
  action text not null,
  target_type text not null,   -- 'review', 'order', 'license', 'user', 'content_asset', etc
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_brand_created on audit_log(brand_id, created_at desc);
create index idx_audit_target on audit_log(target_type, target_id);
create index idx_audit_actor on audit_log(actor_type, actor_id);
