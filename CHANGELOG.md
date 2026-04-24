# Rulepack Changelog

All notable changes to the Rulepack platform (apps/web + packages/*).
Kits have their own changelogs under `packages/kits/<kit>/CHANGELOG.md`.

## [Unreleased]

### Added (2026-04-23 W0 bootstrap)
- Monorepo scaffolding (pnpm workspaces)
- Supabase schema v1 with 18 tables, all multi-tenant via `brand_id`
- `@rulepack/db` — typed clients, `scoped(brandId)` helper with tests
- `@rulepack/content-pipeline`:
  - LLM provider abstraction (Claude + OpenAI fallback, tracked wrapper with daily cost cap)
  - Rubric loader (50 checks, 8 categories) + system-prompt formatter
  - 3-pass review pipeline (Haiku inventory → Sonnet rubric → Opus ranking) with evidence validator
  - Double-gate anonymization (regex + LLM judge)
  - 5 content generators (OG card, X thread, blog, LinkedIn, Reddit draft)
- `@rulepack/cli` — `rulepack install` command with license verification + merge strategies
- `apps/web` Next.js 15 App Router:
  - Landing, /review, /r/[share_id], /quiz, /pro, /kits/[slug], /about, /legal/*, /dashboard/*, /blog/*, /admin/approve
  - API: /api/waitlist, /api/review, /api/quiz, /api/upload, /api/inngest, /api/webhooks/lemonsqueezy, /api/checkout/kit/[slug], /api/v1/licenses/verify, /api/v1/telemetry, /api/og/score/[reviewId], /api/cron/cleanup-uploads, /api/admin/content-assets/[id], /api/auth/magic-link, /api/auth/callback, /api/health, /api/health/deep
  - Inngest functions: review-run, content-extract, content-generate, publish-asset
  - Magic-link auth with middleware-enforced dashboard protection
  - Admin approval swipe UI with keyboard + touch gestures
- Publishers for Blog, X, LinkedIn (company-page)
- Config (`packages/config`): rubric.yaml (50 checks), thresholds.yaml, scheduling.yaml, content-templates.yaml
- Tests: scoped helper, evidence validator, anonymization regex+double-gate, OG generator, quiz tree, logger
- Rubric contract tests with 7 broken-* fixtures (security, memory, commands, mcp, hooks, settings, anti-patterns)
- Launch kit content: `packages/kits/security-baseline/` + `founders-os/` with build-tarballs.sh
- GitHub Actions CI (lint + typecheck + test + build) + separation-check workflow
- Dev tooling: Justfile, .prettierrc, ESLint config, Sentry-ready error boundary
- Docs: `FEATURES.md` (12-feature spec), `docs/ACTIONS.md` (user manual tasks), `docs/DEV.md`, `docs/sessions/2026-04-23-w0-bootstrap.md`, `MANUAL-TODO.md`

### Not yet
- Video generator (Remotion + ElevenLabs) — W7-W8
- Upload UI integration in review-form — W5
- Pro-Dashboard solution add via CLI — W11
- Full iubenda-generated legal pages — W11
