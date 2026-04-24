-- Rulepack initial schema · 2026-04-25 · W1
-- Multi-tenant foundation: every row carries brand_id for future B2B managed-content-ops.
-- Phase 1 has exactly one brand (Rulepack); schema is ready for many.

create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- ==========================================================================
-- BRANDS (multi-tenant root)
-- ==========================================================================
create table brands (
  id uuid primary key default uuid_generate_v4(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,32}$'),
  name text not null,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

insert into brands (slug, name) values ('rulepack', 'Rulepack');

-- ==========================================================================
-- USERS (auth-linked). Magic-link + GitHub OAuth.
-- ==========================================================================
create table users (
  id uuid primary key, -- matches auth.users.id
  brand_id uuid not null references brands(id) on delete restrict,
  email text not null,
  pro_tier_active boolean not null default false,
  pro_tier_expires_at timestamptz,
  trial_ends_at timestamptz,
  lemon_squeezy_customer_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, email)
);

create index idx_users_brand on users(brand_id);
create index idx_users_pro on users(pro_tier_active) where pro_tier_active = true;

-- ==========================================================================
-- WAITLIST (pre-launch email capture)
-- ==========================================================================
create table waitlist_signups (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null default (select id from brands where slug = 'rulepack') references brands(id) on delete restrict,
  email text not null,
  source text default 'landing',
  utm_source text,
  utm_medium text,
  utm_campaign text,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now(),
  unique (brand_id, email)
);

create index idx_waitlist_brand_created on waitlist_signups(brand_id, created_at desc);

-- ==========================================================================
-- REVIEWS
-- ==========================================================================
create type review_source as enum ('github', 'zip');
create type review_status as enum ('pending', 'running', 'completed', 'failed');

create table reviews (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  user_id uuid references users(id) on delete set null,  -- null for anonymous free reviews
  source_type review_source not null,
  source_ref text not null,                                -- github "owner/repo[#ref]" or upload filename
  source_size_bytes integer,
  status review_status not null default 'pending',
  score integer check (score between 0 and 100),
  started_at timestamptz,
  completed_at timestamptz,
  failed_reason text,
  consent_content_use boolean not null default false,
  consent_snippets boolean not null default false,
  share_token text not null default encode(gen_random_bytes(12), 'base64'),
  ip_hash text,
  created_at timestamptz not null default now(),
  unique (share_token)
);

create index idx_reviews_brand_created on reviews(brand_id, created_at desc);
create index idx_reviews_user on reviews(user_id) where user_id is not null;
create index idx_reviews_status on reviews(status) where status in ('pending', 'running');
create index idx_reviews_consent on reviews(brand_id, consent_content_use, completed_at) where consent_content_use = true;

-- ==========================================================================
-- FINDINGS
-- ==========================================================================
create type finding_severity as enum ('critical', 'high', 'medium', 'low', 'info');

create table findings (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  review_id uuid not null references reviews(id) on delete cascade,
  check_id text not null,                    -- SEC-01, MEM-03, etc.
  category text not null,                    -- security, memory, rules, commands, hooks, mcp, settings, anti-patterns
  severity finding_severity not null,
  title text not null,
  evidence_file text,
  evidence_line_start integer,
  evidence_line_end integer,
  evidence_snippet text,
  fix_suggestion text,
  fix_code_diff text,
  confidence numeric(3,2) check (confidence between 0 and 1),
  is_top3 boolean not null default false,
  is_validated boolean not null default false,   -- did evidence.snippet validate against input?
  created_at timestamptz not null default now()
);

create index idx_findings_review on findings(review_id);
create index idx_findings_brand_check on findings(brand_id, check_id);
create index idx_findings_severity on findings(severity, is_top3) where is_validated = true;

-- ==========================================================================
-- REVIEW_ARTIFACTS (raw LLM outputs, for debugging/replay)
-- ==========================================================================
create table review_artifacts (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  review_id uuid not null references reviews(id) on delete cascade,
  kind text not null,                        -- inventory, rubric_pass, ranking_pass, anonymization
  payload jsonb not null,
  llm_model text,
  input_tokens integer,
  output_tokens integer,
  cost_usd numeric(10,4),
  duration_ms integer,
  created_at timestamptz not null default now()
);

create index idx_artifacts_review_kind on review_artifacts(review_id, kind);

-- ==========================================================================
-- CONTENT PIPELINE
-- ==========================================================================
create type content_format as enum (
  'video_short', 'og_card', 'og_story', 'twitter_thread', 'linkedin_post',
  'blog_post', 'reddit_draft', 'newsletter_snippet', 'carousel'
);

create type asset_status as enum (
  'generating', 'awaiting_approval', 'approved', 'rejected', 'published', 'failed', 'discarded'
);

create table content_seeds (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  review_id uuid not null references reviews(id) on delete cascade,
  anonymization_passed boolean not null default false,
  score integer not null,
  hook_candidates jsonb not null default '[]'::jsonb,
  story_beats jsonb not null default '[]'::jsonb,
  chosen_finding_ids uuid[] not null default '{}'::uuid[],
  created_at timestamptz not null default now(),
  unique (review_id)
);

create index idx_seeds_brand_created on content_seeds(brand_id, created_at desc) where anonymization_passed = true;

create table content_assets (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  seed_id uuid not null references content_seeds(id) on delete cascade,
  format content_format not null,
  template_id text not null,
  status asset_status not null default 'generating',
  confidence_score numeric(3,2),
  storage_path text,
  payload jsonb not null default '{}'::jsonb,
  generator_cost_cents integer,
  failed_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_assets_seed on content_assets(seed_id);
create index idx_assets_status on content_assets(brand_id, status, created_at desc);
create index idx_assets_awaiting on content_assets(created_at) where status = 'awaiting_approval';

create table publishing_jobs (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  asset_id uuid not null references content_assets(id) on delete cascade,
  platform text not null,                   -- youtube_shorts, x, linkedin, tiktok, instagram, blog, reddit_draft
  scheduled_at timestamptz not null,
  posted_at timestamptz,
  external_id text,
  external_url text,
  status text not null default 'scheduled', -- scheduled, publishing, published, failed, cancelled
  error text,
  retry_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (asset_id, platform)
);

create index idx_jobs_brand_scheduled on publishing_jobs(brand_id, status, scheduled_at)
  where status in ('scheduled', 'publishing');

create table metrics (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  publishing_job_id uuid not null references publishing_jobs(id) on delete cascade,
  platform text not null,
  fetched_at timestamptz not null default now(),
  views integer not null default 0,
  likes integer not null default 0,
  comments integer not null default 0,
  shares integer not null default 0,
  watch_time_seconds integer,
  ctr numeric(5,4),
  raw jsonb
);

create index idx_metrics_job on metrics(publishing_job_id, fetched_at desc);

-- ==========================================================================
-- KITS + SOLUTIONS + LICENSES + ORDERS
-- ==========================================================================
create table kits (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  slug text not null,
  name text not null,
  tagline text,
  description text,
  price_chf integer not null,              -- minor units (rappen) for precision
  price_chf_display integer not null,      -- display price for strike-through
  stack_tags text[] not null default '{}',
  included_solutions text[] not null default '{}',
  version text not null default '1.0.0',
  lemon_squeezy_product_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, slug)
);

create table solutions (
  id text primary key,                      -- e.g. "sec-sandbox-hook"
  brand_id uuid not null references brands(id) on delete restrict,
  title text not null,
  category text not null,
  stack_tags text[] not null default '{}',
  skill_level text not null check (skill_level in ('beginner', 'intermediate', 'advanced')),
  addresses_checks text[] not null default '{}', -- e.g. ['SEC-01', 'SEC-02']
  current_version text not null default '1.0.0',
  is_pro_only boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_solutions_brand_cat on solutions(brand_id, category) where is_active;
create index idx_solutions_addresses on solutions using gin(addresses_checks);

create table solution_files (
  id uuid primary key default uuid_generate_v4(),
  solution_id text not null references solutions(id) on delete cascade,
  version text not null,
  path text not null,
  content text not null,                    -- small enough to inline; large assets go to Storage
  checksum_sha256 text not null,
  created_at timestamptz not null default now(),
  unique (solution_id, version, path)
);

create table orders (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  user_id uuid references users(id) on delete set null,
  email text not null,
  kit_id uuid references kits(id) on delete set null,
  amount_chf integer not null,              -- rappen
  currency text not null default 'CHF',
  lemon_squeezy_order_id text,
  status text not null default 'pending',   -- pending, paid, refunded, failed
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  refunded_at timestamptz
);

create index idx_orders_brand_created on orders(brand_id, created_at desc);
create index idx_orders_email on orders(email);

create table licenses (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  user_id uuid references users(id) on delete set null,
  kit_id uuid not null references kits(id) on delete restrict,
  order_id uuid references orders(id) on delete set null,
  license_key text not null unique,
  is_active boolean not null default true,
  activated_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_licenses_brand on licenses(brand_id) where is_active = true;
create index idx_licenses_user on licenses(user_id) where is_active = true;

-- ==========================================================================
-- QUIZ SESSIONS (analytics)
-- ==========================================================================
create table quiz_sessions (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  session_id text not null,                 -- client-generated, anonymous
  answers jsonb not null default '{}'::jsonb,
  completed boolean not null default false,
  recommendation text,
  email text,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index idx_quiz_brand_created on quiz_sessions(brand_id, started_at desc);

-- ==========================================================================
-- NEWSLETTER
-- ==========================================================================
create table newsletter_issues (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  issue_number integer not null,
  subject text not null,
  preview_text text,
  mdx_body text not null,
  status text not null default 'draft',     -- draft, scheduled, sent
  scheduled_at timestamptz,
  sent_at timestamptz,
  resend_broadcast_id text,
  stats jsonb,                              -- opens, clicks, unsubscribes once fetched
  created_at timestamptz not null default now(),
  unique (brand_id, issue_number)
);

-- ==========================================================================
-- RATE LIMITING (fallback when Redis unavailable)
-- ==========================================================================
create table rate_limits (
  key text primary key,
  count integer not null default 0,
  window_start timestamptz not null default now()
);

-- ==========================================================================
-- UPDATE TRIGGERS
-- ==========================================================================
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger users_set_updated_at before update on users
  for each row execute function set_updated_at();
create trigger kits_set_updated_at before update on kits
  for each row execute function set_updated_at();
create trigger solutions_set_updated_at before update on solutions
  for each row execute function set_updated_at();
create trigger content_assets_set_updated_at before update on content_assets
  for each row execute function set_updated_at();

-- ==========================================================================
-- RLS SKELETON (Phase 2 — full policies later). For now, enable RLS on
-- sensitive tables but keep service-role bypass. Client-side queries use
-- the scoped-helper (db.scoped(brand_id)) instead of RLS for Phase 1.
-- ==========================================================================
alter table reviews enable row level security;
alter table findings enable row level security;
alter table users enable row level security;
alter table licenses enable row level security;
alter table orders enable row level security;

-- Public read on shareable review results
create policy reviews_public_share on reviews for select
  using (status = 'completed');
