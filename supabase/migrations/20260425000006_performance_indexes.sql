-- Performance indexes added after initial schema stabilized.
-- Safe to apply incrementally — all IF NOT EXISTS guarded.

-- Content asset approval queue fast-path (most common admin query)
create index if not exists idx_content_assets_approval_queue
  on content_assets(brand_id, created_at)
  where status = 'awaiting_approval';

-- Published content listing (for /blog index + OG-card lookups)
create index if not exists idx_publishing_jobs_published_recent
  on publishing_jobs(brand_id, platform, posted_at desc)
  where status = 'published';

-- Pro-tier expiry reminders (T+25 email cron)
create index if not exists idx_users_trial_ending
  on users(brand_id, trial_ends_at)
  where pro_tier_active = true and trial_ends_at is not null;

-- Findings search by severity for admin dashboards
create index if not exists idx_findings_severity_created
  on findings(brand_id, severity, created_at desc)
  where severity in ('critical', 'high');

-- License key lookups from CLI (frequent during install)
create index if not exists idx_licenses_active_keys
  on licenses(license_key)
  where is_active = true;

-- Orders by email for support lookups
create index if not exists idx_orders_email_status
  on orders(email, status);

-- Audit log grouping
create index if not exists idx_audit_action_created
  on audit_log(action, created_at desc);
