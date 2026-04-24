-- Add a `feature_flags` table for runtime toggles that survive restarts.
-- Keeps CONTENT_META_ENABLED, CONTENT_PIPELINE_HEALTH etc. in one place so admin page
-- can toggle without Vercel redeploys (W11 — currently env-var-only).

create table feature_flags (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  key text not null,
  value text not null,
  updated_at timestamptz not null default now(),
  unique (brand_id, key)
);

create index idx_feature_flags_brand on feature_flags(brand_id);

-- Seed defaults
insert into feature_flags (brand_id, key, value)
select b.id, k.key, k.value
from brands b
cross join (values
  ('content_meta_enabled', 'true'),
  ('content_pipeline_health', 'healthy'),
  ('video_generator_enabled', 'false'),
  ('tiktok_publisher_enabled', 'false'),
  ('marketplace_enabled', 'false')
) as k(key, value)
where b.slug = 'rulepack'
on conflict (brand_id, key) do nothing;

-- Review-run attribution — track which UTMs brought a reviewer in, per review_id
alter table reviews
  add column if not exists utm_source text,
  add column if not exists utm_medium text,
  add column if not exists utm_campaign text;

create index if not exists idx_reviews_utm_source on reviews(brand_id, utm_source)
  where utm_source is not null;
