-- Newsletter subscribers. Separate from waitlist — this is the recurring weekly list.
-- Waitlist is a one-time launch announcement; this is the forever list.

create table newsletter_subscribers (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  email text not null,
  source text not null default 'landing',  -- landing, pro_signup, kit_purchase, manual
  is_active boolean not null default true,
  confirmed_at timestamptz,                 -- double-opt-in timestamp
  unsubscribed_at timestamptz,
  resend_contact_id text,
  created_at timestamptz not null default now(),
  unique (brand_id, email)
);

create index idx_newsletter_brand_active on newsletter_subscribers(brand_id, is_active)
  where is_active = true;

-- Simple open/click tracking — richer fields added when Resend delivery stats land.
create table newsletter_events (
  id uuid primary key default uuid_generate_v4(),
  brand_id uuid not null references brands(id) on delete restrict,
  subscriber_id uuid references newsletter_subscribers(id) on delete cascade,
  issue_id uuid references newsletter_issues(id) on delete cascade,
  event_type text not null check (event_type in ('sent', 'delivered', 'opened', 'clicked', 'bounced', 'unsubscribed')),
  metadata jsonb,
  created_at timestamptz not null default now()
);

create index idx_nl_events_issue_type on newsletter_events(issue_id, event_type);
