/**
 * Rulepack DB types — manually curated for Phase 1.
 * Will be replaced by `supabase gen types typescript` output once schema stabilizes (W6+).
 */

export type Uuid = string;
export type Timestamp = string;

export type ReviewSource = 'github' | 'zip';
export type ReviewStatus = 'pending' | 'running' | 'completed' | 'failed';
export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type ContentFormat =
  | 'video_short'
  | 'og_card'
  | 'og_story'
  | 'twitter_thread'
  | 'linkedin_post'
  | 'blog_post'
  | 'reddit_draft'
  | 'newsletter_snippet'
  | 'carousel';

export type AssetStatus =
  | 'generating'
  | 'awaiting_approval'
  | 'approved'
  | 'rejected'
  | 'published'
  | 'failed'
  | 'discarded';

export type PublishingStatus = 'scheduled' | 'publishing' | 'published' | 'failed' | 'cancelled';

export interface Brand {
  id: Uuid;
  slug: string;
  name: string;
  config: Record<string, unknown>;
  created_at: Timestamp;
}

export interface User {
  id: Uuid;
  brand_id: Uuid;
  email: string;
  pro_tier_active: boolean;
  pro_tier_expires_at: Timestamp | null;
  trial_ends_at: Timestamp | null;
  lemon_squeezy_customer_id: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface WaitlistSignup {
  id: Uuid;
  brand_id: Uuid;
  email: string;
  source: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  ip_hash: string | null;
  user_agent: string | null;
  created_at: Timestamp;
}

export interface Review {
  id: Uuid;
  brand_id: Uuid;
  user_id: Uuid | null;
  source_type: ReviewSource;
  source_ref: string;
  source_size_bytes: number | null;
  status: ReviewStatus;
  score: number | null;
  started_at: Timestamp | null;
  completed_at: Timestamp | null;
  failed_reason: string | null;
  consent_content_use: boolean;
  consent_snippets: boolean;
  share_token: string;
  ip_hash: string | null;
  created_at: Timestamp;
}

export interface FindingEvidence {
  file_path: string;
  line_start?: number | null;
  line_end?: number | null;
  snippet?: string | null;
}

export interface Finding {
  id: Uuid;
  brand_id: Uuid;
  review_id: Uuid;
  check_id: string;
  category: string;
  severity: FindingSeverity;
  title: string;
  evidence_file: string | null;
  evidence_line_start: number | null;
  evidence_line_end: number | null;
  evidence_snippet: string | null;
  fix_suggestion: string | null;
  fix_code_diff: string | null;
  confidence: number | null;
  is_top3: boolean;
  is_validated: boolean;
  created_at: Timestamp;
}

export interface ContentSeed {
  id: Uuid;
  brand_id: Uuid;
  review_id: Uuid;
  anonymization_passed: boolean;
  score: number;
  hook_candidates: unknown[];
  story_beats: unknown[];
  chosen_finding_ids: Uuid[];
  created_at: Timestamp;
}

export interface ContentAsset {
  id: Uuid;
  brand_id: Uuid;
  seed_id: Uuid;
  format: ContentFormat;
  template_id: string;
  status: AssetStatus;
  confidence_score: number | null;
  storage_path: string | null;
  payload: Record<string, unknown>;
  generator_cost_cents: number | null;
  failed_reason: string | null;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface PublishingJob {
  id: Uuid;
  brand_id: Uuid;
  asset_id: Uuid;
  platform: string;
  scheduled_at: Timestamp;
  posted_at: Timestamp | null;
  external_id: string | null;
  external_url: string | null;
  status: PublishingStatus;
  error: string | null;
  retry_count: number;
  created_at: Timestamp;
}

export interface Kit {
  id: Uuid;
  brand_id: Uuid;
  slug: string;
  name: string;
  tagline: string | null;
  description: string | null;
  price_chf: number;
  price_chf_display: number;
  stack_tags: string[];
  included_solutions: string[];
  version: string;
  lemon_squeezy_product_id: string | null;
  is_active: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface Solution {
  id: string;
  brand_id: Uuid;
  title: string;
  category: string;
  stack_tags: string[];
  skill_level: 'beginner' | 'intermediate' | 'advanced';
  addresses_checks: string[];
  current_version: string;
  is_pro_only: boolean;
  is_active: boolean;
  created_at: Timestamp;
  updated_at: Timestamp;
}

export interface License {
  id: Uuid;
  brand_id: Uuid;
  user_id: Uuid | null;
  kit_id: Uuid;
  order_id: Uuid | null;
  license_key: string;
  is_active: boolean;
  activated_at: Timestamp | null;
  revoked_at: Timestamp | null;
  created_at: Timestamp;
}

export interface Order {
  id: Uuid;
  brand_id: Uuid;
  user_id: Uuid | null;
  email: string;
  kit_id: Uuid | null;
  amount_chf: number;
  currency: string;
  lemon_squeezy_order_id: string | null;
  status: 'pending' | 'paid' | 'refunded' | 'failed';
  created_at: Timestamp;
  paid_at: Timestamp | null;
  refunded_at: Timestamp | null;
}

/**
 * Database-shape mapping for `Database` generic in supabase-js.
 * Keep in sync with SQL migrations.
 */
export interface Database {
  public: {
    Tables: {
      brands: { Row: Brand; Insert: Partial<Brand>; Update: Partial<Brand> };
      users: { Row: User; Insert: Partial<User>; Update: Partial<User> };
      waitlist_signups: {
        Row: WaitlistSignup;
        Insert: Partial<WaitlistSignup>;
        Update: Partial<WaitlistSignup>;
      };
      reviews: { Row: Review; Insert: Partial<Review>; Update: Partial<Review> };
      findings: { Row: Finding; Insert: Partial<Finding>; Update: Partial<Finding> };
      content_seeds: {
        Row: ContentSeed;
        Insert: Partial<ContentSeed>;
        Update: Partial<ContentSeed>;
      };
      content_assets: {
        Row: ContentAsset;
        Insert: Partial<ContentAsset>;
        Update: Partial<ContentAsset>;
      };
      publishing_jobs: {
        Row: PublishingJob;
        Insert: Partial<PublishingJob>;
        Update: Partial<PublishingJob>;
      };
      kits: { Row: Kit; Insert: Partial<Kit>; Update: Partial<Kit> };
      solutions: { Row: Solution; Insert: Partial<Solution>; Update: Partial<Solution> };
      licenses: { Row: License; Insert: Partial<License>; Update: Partial<License> };
      orders: { Row: Order; Insert: Partial<Order>; Update: Partial<Order> };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      review_source: ReviewSource;
      review_status: ReviewStatus;
      finding_severity: FindingSeverity;
      content_format: ContentFormat;
      asset_status: AssetStatus;
    };
  };
}

export type Tables<TableName extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][TableName]['Row'];
