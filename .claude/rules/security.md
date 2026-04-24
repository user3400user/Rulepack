# Rulepack — Security Rules

## Absolute Prohibitions
- NO direct Claude/OpenAI API calls outside `packages/content-pipeline/src/llm/` providers.
- NO plaintext secrets in code/rules/commands. All secrets via `.env.local` or Vercel env.
- NO user-code persisted beyond 7 days (automated cleanup cron).
- NO user-code shipped to ANY third-party (TTS, captions, publishers) — only anonymized Finding summaries reach those services.
- NO eval/exec on user input. Review uploads go through Claude only.

## Multi-Tenant
- EVERY table has `brand_id`. EVERY query through `db.scoped(brandId)`.
- No cross-brand reads or writes. Phase 1 has one brand; discipline matters now.
- RLS enabled on sensitive tables (reviews, findings, users, licenses, orders) — service-role bypass only in server-side Inngest workers.

## Review-Engine Privacy
- Uploads TTL: 7 days. Cron `fn:cleanup.reviews` runs nightly.
- Consent gates:
  - `consent_content_use=true` required before `content.extract` worker fires
  - Separate `consent_snippets=true` gate for using code snippets (vs just meta) in content
- Delete endpoint `/api/reviews/:share_token/delete` — 24h SLA, email confirmation.
- Privacy policy prominent disclosure: "Your code passes through Anthropic's API. Anthropic does not train on Commercial API content (zero-retention)."

## Anti-Hallucination
- Every finding MUST carry `evidence.file_path` and `evidence.snippet`.
- Post-Pass-2 validator: `evidence.snippet` substring-search against concatenated input. Missing → drop finding, log as `validation_failed`.
- Confidence score <0.6 → finding dropped.

## Content Anonymization (Double-Gate)
- Gate 1: Haiku judge scans snippets for identifiable markers (company/repo/domain/person names).
- Gate 2: Regex PascalCase-detection for proprietary package names.
- Either gate flags → snippet replaced with generic equivalent or entire finding dropped from content pipeline.

## API Surface
- Public endpoints: `/` landing, `/quiz`, `/r/:share_token`, `/blog/*`, `/kits/*`, `/api/health`, `/api/waitlist`, `/api/review` (rate-limited), `/api/og/*`.
- Authenticated: `/dashboard/*` (Magic-link + GitHub OAuth).
- Admin: `/admin/*` (TOTP + password).
- Webhooks: `/api/webhooks/lemonsqueezy` (signature-verified), `/api/webhooks/youtube`, etc.

## Rate Limiting
- `/api/review`: 5/day/IP anonymous, 20/day authenticated, unlimited Pro. Upstash Redis sliding window.
- `/api/waitlist`: 3/hour/IP.
- Cloudflare Turnstile triggered on `/api/review` after scan #2/day/IP.
- Daily cost guardrail: `ANTHROPIC_DAILY_CAP_USD=100` hard-check before Pass-1.

## Secrets Management
- `.env.local` never committed (in `.gitignore`).
- `.env.example` committed with placeholder values.
- Separate Anthropic workspace + API key from NexoFlow — tracked in billing console.
- Lemon Squeezy webhook signature validated on every incoming call.
