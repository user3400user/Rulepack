# What's Done

A flat checklist of everything shipped in W0 (2026-04-23 → 2026-04-24).
Use this to verify completeness before pushing to GitHub and starting W1.

## Infrastructure
- [x] Monorepo (pnpm workspaces)
- [x] TypeScript strict base config
- [x] ESLint + Prettier
- [x] GitHub Actions CI (quality + build + separation-check + config-validation)
- [x] Justfile for dev shortcuts
- [x] Dev-bootstrap script
- [x] Config-validation script
- [x] Kit-release tarball builder

## Database (Supabase)
- [x] Initial schema migration: 18 tables, all brand_id-scoped
- [x] Storage buckets migration (4 buckets: claude-uploads, kit-releases, content-blog, content-assets)
- [x] Newsletter tables migration
- [x] Feature-flags + UTM columns migration
- [x] Seed data for launch kits + 3 stub solutions

## Packages
- [x] @rulepack/db — typed clients + scoped(brandId) helper + types + tests
- [x] @rulepack/content-pipeline — LLM provider/Claude/OpenAI/Tracked, rubric loader, 3-pass review pipeline, evidence validator, anonymization (regex + LLM + double-gate), 5 content generators
- [x] @rulepack/cli — install kit + add solution + verify license + telemetry + tests
- [x] packages/config — rubric (50 checks), thresholds, scheduling, content-templates, solutions-launch
- [x] packages/kits — Security Baseline + Founder's OS with full content

## Web app (Next.js 15 App Router)

### Public pages
- [x] / — Landing with hero, kits, waitlist, pre-order CTA
- [x] /review — Free review form (GitHub + zip upload)
- [x] /r/[share_id] — Result page with score, findings, share buttons
- [x] /r/[share_id]/delete — Self-service deletion
- [x] /quiz — 5-question decision tree
- [x] /pro — Pro subscription upgrade
- [x] /kits/[slug] — Kit detail (security-baseline, founders-os)
- [x] /blog + /blog/[slug] — MDX blog served from Storage
- [x] /about — About page (faceless-messaging)
- [x] /legal/privacy + /terms + /refunds + /impressum
- [x] /launch — Soft-launch campaign page (noindex)
- [x] /welcome — Post-purchase redirect target
- [x] /waitlist-confirmed — Post-waitlist thank-you
- [x] /login — Magic-link auth

### Dashboard
- [x] /dashboard layout with sidebar
- [x] /dashboard (overview stat cards)
- [x] /dashboard/library + /dashboard/library/[id]
- [x] /dashboard/reviews + /dashboard/reviews/[id] redirect
- [x] /dashboard/kits
- [x] /dashboard/billing
- [x] /dashboard/updates (newsletter archive)
- [x] /dashboard/settings (account, signout)

### Admin
- [x] /admin (read-only stats)
- [x] /admin/approve (swipe approval queue)
- [x] /admin/pipeline (feature-flag + pipeline-health)
- [x] /admin/newsletter (draft review)

### API
- [x] /api/health + /api/health/deep
- [x] /api/waitlist
- [x] /api/quiz
- [x] /api/upload (multipart file upload)
- [x] /api/review (POST + status GET)
- [x] /api/reviews/[share_token]/delete
- [x] /api/og/score/[reviewId] (Satori-rendered)
- [x] /api/checkout/kit/[slug] (LS redirect)
- [x] /api/webhooks/lemonsqueezy (signature-verified)
- [x] /api/webhooks/waitlist-welcome
- [x] /api/cron/cleanup-uploads
- [x] /api/auth/magic-link + /callback + /signout
- [x] /api/inngest (hosts 8 Inngest functions)
- [x] /api/admin/content-assets/[id]
- [x] /api/admin/metrics
- [x] /api/admin/flags
- [x] /api/v1/licenses/verify
- [x] /api/v1/telemetry
- [x] /api/v1/solutions (list + search + detail + install)

### Inngest functions
- [x] review-run (3-pass pipeline)
- [x] content-extract (anonymization + fan-out)
- [x] content-generate (per-format generator)
- [x] publish-asset (per-platform publisher)
- [x] publish-schedule (every 10 min cron)
- [x] metrics-pull (hourly YouTube stats)
- [x] newsletter-build (Sunday draft)
- [x] cleanup-failed-assets (nightly)

### Publishers
- [x] Blog (writes MDX to Supabase Storage)
- [x] X/Twitter (thread via API v2)
- [x] LinkedIn (company-page via UGC API)

### Emails (React-Email)
- [x] Order confirmation
- [x] Install check-in (T+2)
- [x] Review unlock (T+7)
- [x] Pro trial reminder (T+25)
- [x] Waitlist welcome

### Middleware + auth
- [x] Magic-link auth with Supabase
- [x] Middleware-enforced dashboard + admin routes
- [x] Admin email-allowlist via env

### Observability
- [x] Sentry client + server configs
- [x] Structured logger with secret redaction
- [x] Plausible event helper with typed event names

### UI components
- [x] WaitlistForm + PreOrderButton + ReviewForm + QuizForm
- [x] ScoreDisplay + FindingCard + LockedFindingCard + ShareButtons
- [x] DeleteReviewForm + MagicLinkForm + ApprovalQueue
- [x] SiteFooter + JsonLd + ContentSafetyCheck

### Error pages
- [x] not-found.tsx
- [x] error.tsx
- [x] robots.ts + sitemap.ts + manifest.json

## Tests (18 files)
- [x] scoped helper
- [x] evidence validator
- [x] anonymization: regex-gate, llm-gate, double-gate
- [x] generators: og-card, twitter-thread, blog-post
- [x] rubric loader + system-prompt
- [x] provider (selectTier, estimateCost)
- [x] quiz-tree
- [x] logger
- [x] cn helper
- [x] rate-limit
- [x] utm
- [x] errors
- [x] github source parsing (partial)
- [x] rate-limit (memory fallback)
- [x] platform-slots (scheduling.yaml sanity)
- [x] CLI add (mock server)
- [x] rubric contract tests (self-consistency)

## Documentation
- [x] README
- [x] CHANGELOG
- [x] CONTRIBUTING
- [x] LICENSE (proprietary)
- [x] FEATURES.md (12-feature spec)
- [x] MANUAL-TODO.md (user action list)
- [x] STATUS.md (daily snapshot template)
- [x] docs/ACTIONS.md (W1 step-by-step)
- [x] docs/DEV.md (dev guide)
- [x] docs/ARCHITECTURE.md (system design)
- [x] docs/OPERATIONS.md (incident runbook)
- [x] docs/sessions/2026-04-23-w0-bootstrap.md
- [x] docs/sessions/2026-04-24-w0-extended-build.md
- [x] docs/WHATS-DONE.md (this file)
- [x] .claude/rules (6 project rules: project, security, frontend, backend, workflow, testing)
- [x] .claude/commands (3 slash commands: session-end, gate-check, content-batch)
- [x] .claude/hooks (3 hooks: pre-commit time-lock, pre-push separation, post-tool-use)

## Rubric + fixtures
- [x] 50 checks in 8 categories (security, memory, rules, commands, hooks, mcp, settings, anti-patterns)
- [x] 7 broken-* fixtures: security, memory, commands, mcp, hooks, settings, anti-patterns
- [x] Self-consistency contract test

## Kit content
- [x] Security Baseline: 3 rules + 2 hooks + 3 commands + settings template + README + CHANGELOG
- [x] Founder's OS: 5 commands + 2 hooks + 1 rule + 3 memory templates + README + CHANGELOG

## What's intentionally NOT done (see MANUAL-TODO.md)
- Deploy infrastructure (Vercel, Supabase production, Lemon Squeezy store, domain, social handles, brand assets, iubenda legal, Anthropic workspace, OpenAI project, ElevenLabs voice selection, Submagic account)
- Video pipeline (W7-W8)
- Real MDX rendering (W9)
- TikTok publisher (W7+, pending API access)
- Instagram publisher (Phase 1b)
- Full solutions library (15 target at W12, 40 by M3)
- CLI published to npm (W7)
- iubenda-generated legal pages embedded
- Content-pipeline running against real Anthropic API (Phase 1a validation W5)
