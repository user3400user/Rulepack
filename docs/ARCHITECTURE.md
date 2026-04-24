# Rulepack Architecture

High-level map of the system. For implementation details, see code + inline docs.

## System shape

```
                                        ┌──────────────────┐
                                        │   Next.js 15     │
                                        │   (Vercel Edge + │
                                        │    Node runtime) │
                                        └──────────────────┘
                                                │
                    ┌───────────────────────────┼────────────────────────┐
                    │                           │                        │
                    ▼                           ▼                        ▼
          ┌──────────────────┐       ┌──────────────────┐      ┌──────────────────┐
          │  User surfaces   │       │    API routes    │      │    Inngest       │
          │  (SSR pages)     │       │  /api/review,    │      │  (async workers) │
          │  /, /review, /r/ │       │  /api/waitlist,  │      │  reviewRun,      │
          │  /kits/*, /blog  │       │  /api/webhooks/* │      │  contentExtract, │
          │  /dashboard/*,   │       │  /api/og/*,      │      │  contentGenerate,│
          │  /admin/*        │       │  /api/v1/*       │      │  publishAsset    │
          └──────────────────┘       └──────────────────┘      └──────────────────┘
                    │                           │                        │
                    └───────────────────────────┼────────────────────────┘
                                                ▼
                                      ┌──────────────────┐
                                      │     Supabase     │
                                      │ Postgres + Auth  │
                                      │ + Storage + RLS  │
                                      │ all tables have  │
                                      │    brand_id      │
                                      └──────────────────┘
                                                │
                                                ▼
           ┌─────────────────────────────────────────────────────────┐
           │   External services (accessed only via packages)         │
           │  ─────────────────────────────────────────────────────── │
           │  Anthropic Claude (review + content gen, via LLMProvider)│
           │  OpenAI (TTS fallback, LLM fallback)                     │
           │  ElevenLabs (TTS for video pipeline, Phase 1b)           │
           │  Submagic (captions, Phase 1b)                           │
           │  Lemon Squeezy (payment, Merchant of Record)             │
           │  Resend (transactional + newsletter email)               │
           │  Upstash Redis (rate limiting)                           │
           │  Cloudflare Turnstile (anti-abuse)                       │
           │  Sentry (error tracking)                                 │
           │  X API / LinkedIn API (publishing)                       │
           └─────────────────────────────────────────────────────────┘
```

## Layers

### apps/web
Everything user-facing lives here. Pages, API routes, Inngest function registrations,
components, middleware, email templates.

### packages/db
Typed Supabase client factories + multi-tenant `scoped(brandId)` helper. Single source of
truth for database types. No business logic — just data access primitives.

### packages/content-pipeline
The engine. LLM provider abstraction, rubric loader, review pipeline (3 passes),
anonymization double-gate, content generators (OG, Twitter, blog, LinkedIn, Reddit).
Callable from Inngest functions in apps/web; never from client code.

### packages/cli
The `rulepack` npm package. Installs kits into user `.claude/` directories via
signed tarball download. Only depends on Node.js + a license key — no Rulepack internals.

### packages/config
Hot-reloadable YAML configuration: rubric (50 checks), thresholds (confidence/caps),
scheduling (publish slots), content-templates (generator prompts).

### packages/kits
Shippable kit content. Each kit has its own `.claude/` tree + `CHANGELOG.md`.
Released via `packages/kits/build-tarballs.sh` → Supabase Storage bucket `kit-releases`.

## Flow: free review, end-to-end

1. User POSTs `/api/review` with GitHub URL or zip `upload_token`.
2. Route validates, rate-limits, writes `reviews` row (status=pending), fires Inngest
   event `review.requested`.
3. Inngest `reviewRun` (concurrency=5, retries=0):
   - Fetches the `.claude/` tree (via `lib/github` or `lib/storage`)
   - Runs 3-pass pipeline: Haiku inventory → Sonnet rubric → Opus ranking
   - Validates every finding's evidence.snippet exists verbatim in source
   - Persists findings, updates score
   - Fires `review.completed`
4. Client polls `/api/review/:id/status` or opens `/r/:share_token` directly.

## Flow: content extraction (consented reviews)

1. `review.completed` event with `consent_content_use=true`.
2. Inngest `contentExtract` (concurrency=3, retries=0):
   - Filters findings to severity in (critical, high)
   - Double-gate anonymization: regex → LLM judge → drops or scrubs
   - Builds ContentSeed with hook candidates + story beats
   - Fires 5× `content.generate.requested` events (og, twitter, linkedin, blog, reddit-draft)
3. Inngest `contentGenerate` (concurrency=5, retries=0):
   - Picks the matching generator by format
   - Runs generation (deterministic for og-card, LLM for rest)
   - Routes by confidence score: approved / awaiting_approval / discarded
   - Writes `content_assets` row
4. Cron `publishSchedule` (every 10 min):
   - Finds approved assets without `publishing_jobs` per platform
   - Schedules them with jittered slots
   - Fires `content.publish.requested` for due jobs
5. Inngest `publishAsset` (concurrency=2, retries=3):
   - Platform-specific publisher (blog, X, LinkedIn)
   - Idempotent via `asset_id × platform` unique key
   - Updates `publishing_jobs.status = 'published'`

## Flow: kit purchase

1. User clicks "Get the kit" on `/kits/security-baseline`.
2. Route `/api/checkout/kit/[slug]` looks up Lemon Squeezy product ID, redirects.
3. User pays on Lemon Squeezy hosted checkout.
4. LS fires webhook to `/api/webhooks/lemonsqueezy` with `order_created`.
5. Webhook handler:
   - Validates signature (HMAC-SHA256)
   - Creates/updates `users` row
   - Inserts `orders` row with status=paid
   - Generates license key (RP-XXXXX-XXXXX-XXXXX), inserts `licenses` row
   - Sends order-confirm email via Resend
6. User runs `npx rulepack-cli install security-baseline --license RP-...`.
7. CLI → `/api/v1/licenses/verify` → validates + returns signed tarball URL + SHA256.
8. CLI downloads, verifies checksum, merges into user's `.claude/`, writes `rulepack.lock.json`.

## Security boundaries

- **Client ↔ server:** every endpoint validates input with Zod. No client code touches
  Anthropic/OpenAI/ElevenLabs/etc. directly.
- **Anon read-paths:** `/`, `/review`, `/r/:token`, `/blog`, `/kits/:slug`, `/api/og/*`,
  `/api/v1/solutions`. No auth required.
- **Magic-link gated:** `/dashboard/*`, `/api/v1/solutions/:id` (for pro-only solutions).
- **Admin-allowlist gated:** `/admin/*`, `/api/admin/*`, `/api/admin/metrics`.
- **Service role only:** Inngest workers, webhooks, cron endpoints, license verification.
- **Rate-limited:** `/api/review` (5/day/IP anon), `/api/waitlist` (3/hour/IP),
  `/api/auth/magic-link` (5/hour/IP), `/api/upload` (10/day/IP).
- **Cost-capped:** every Claude call goes through TrackedLLM, which checks daily spend
  before making the call. Cap is $100/day (configurable).

## Multi-tenancy

Everything is multi-tenant-ready from day 1 even though Phase 1 has one brand (Rulepack).

- Every table has `brand_id uuid`.
- Every query goes through `scoped(brandId)` helper which auto-injects brand_id filter on
  SELECT/UPDATE/DELETE and auto-adds brand_id on INSERT/UPSERT.
- Brand ID is resolved from `NEXT_PUBLIC_BRAND_ID` env var at app boot.
- Phase 2 B2B Managed-Content-Ops: swap the brand_id resolution to per-request (from
  subdomain or X-Brand-ID header), nothing else changes.

## Observability

- **Plausible** for privacy-friendly analytics: page views, key goals (waitlist_signup,
  preorder_click, review_start, review_completed, share_click_*, quiz_completed).
- **Sentry** for error tracking: client exceptions, server exceptions, API failures.
- **Inngest dashboard** for pipeline visibility: function runs, retries, failed events.
- **Supabase logs** for DB queries + Auth events.
- **Structured logging** via `lib/logger`: pino-format JSON with secret redaction.

## Deploy topology

- **Vercel** hosts `apps/web`. Region: `fra1` (Frankfurt, EU-latency + DSGVO).
- **Supabase Project** region: `eu-central-1` (Frankfurt).
- **Inngest** hosted, EU endpoint.
- **Cloudflare** for DNS + Turnstile + optional CDN.
- **Resend** EU region for email delivery.

Cost envelope (Phase 1):
- Vercel Hobby / Pro: CHF 0-20/mo
- Supabase Free / Pro: CHF 0-25/mo
- Anthropic API: variable, capped at $100/day
- ElevenLabs Creator: $22/mo
- Submagic Business: $41/mo
- Others: <$50/mo combined
- **Total fixed: ~$100/mo. Variable (API): capped at $100/day, usually <$20/day.**

## What is NOT in the architecture

- Kubernetes, Docker containers, self-hosted infra
- GraphQL
- Microservices
- A separate auth server (Supabase Auth is fine)
- A custom CMS (MDX in Supabase Storage)
- Real-time WebSockets (Supabase Realtime is available but unused Phase 1)
