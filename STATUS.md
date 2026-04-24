# Rulepack Status Snapshot — 2026-04-24 (end of Session N+3-polish)

Run once per day until launch to reconcile against `MANUAL-TODO.md`.

## Repo

- Files: 490 (tracked scope under apps/packages/supabase/tests/docs) — +3 new MDX posts + 1 new fixture .gitignore, net after pre-flight fix + 5 audit fixes
- Packages: 6 (web, db, content-pipeline, cli, config, kits)
- Tests: 33 test files
- **Solutions shipped: 15 / 15 — W12 launch target HIT**
- Blog MDX posts: **12** (9 seeded + 3 added this session)
- Supabase migrations: 10
- Rubric fixtures: 13 broken-* setups (W5 G-Acc minimum 10 exceeded)
- `/fixes` enrichment: all 50 entries now at target depth (≥3 impact paragraphs + detectionNote + before/after code + ≥3 fixSteps + ≥2 verifySteps)
- Platform state: all 12 Tier-1 features live in code. R1-R8 + R-N+1 + R-N+1.5 + R-N+2-prep + R-N+3-polish review passes clean (last 4 reviews: 0 CRITICAL; HIGH applied in-session)
- Git: 5 commits on origin/main (`9af1d95` → `85f60f8`), pushed to github.com/user3400user/Rulepack
- See `docs/sessions/` for full change log per session

## What's green (runnable today)

- Landing, review flow (GitHub URL only — zip W5), result page with share card, quiz, pro-waitlist
- Kit detail pages (Security Baseline, Founder's OS)
- Blog index + post route (reads MDX from Supabase Storage)
- Dashboard: overview, reviews, library + detail, kits, updates, billing, settings
- Admin: approval queue (swipe UI) + stats
- Auth: magic-link, callback, signout, middleware-enforced dashboard + admin gates
- API: waitlist, review (POST + status), quiz, upload, og-card-render, checkout-redirect, licenses-verify, telemetry, solutions-list + detail, admin-metrics, webhooks (LS, waitlist-welcome), deep-health, delete-review
- Inngest: review-run (3-pass: inventory/rubric/ranking), content-extract (double-gate anonymization + fan-out), content-generate (5 formats), publish-asset (blog/X/LinkedIn), publish-schedule (cron)
- Supabase: 18 tables w/ brand_id, 4 storage buckets, RLS skeleton, update triggers
- Kits: real content for Security Baseline (3 rules, 2 hooks, 3 commands, settings template) + Founder's OS (5 commands, 2 hooks, 1 rule, 3 memory templates)
- Rubric: 50 checks in 8 categories, 7 broken-* fixtures with expected.json
- CI: lint + typecheck + format + test + build, plus separation-check workflow
- Dev: Justfile, dev-bootstrap.sh, Sentry configs, CLAUDE.md / rules / commands / hooks

## What's not yet done (blocking)

- [ ] Vercel deploy + DNS
- [ ] Supabase production project + migrations applied
- [ ] Lemon Squeezy store + products + webhook registered
- [ ] Anthropic/OpenAI keys (**separate** from NexoFlow)
- [ ] iubenda generated legal pages embedded
- [ ] At least one real Stripe payment-link for Phase 0 pre-sell (fallback if LS KYC slow)
- [ ] Brand assets (logo, OG-default, profile pictures)
- [ ] Social handles claimed (`@rulepackhq` across X, YT, TikTok, IG, LinkedIn, Reddit, PH, GitHub)

## What's not yet done (not blocking W1)

- [ ] Video pipeline (Remotion + ElevenLabs + Submagic) — W7-W8
- [ ] TikTok publisher (API access review is 2-4 weeks — apply early)
- [ ] Instagram publisher — Phase 1b
- [ ] Real MDX rendering in blog posts (plain-text works) — W9-ish
- [ ] CLI published to npm — W7 after kit-content stabilizes
- [ ] Solution library UI with install-button wiring
- [ ] Tests for more rate-limit flows + github parsing + email sending
- [ ] PostHog for funnel analysis (Phase 2)
- [ ] Real MDX → syntax-highlighted HTML in `/blog/[slug]`

## Kill-gate snapshot

G0 deadline: 2026-05-08. All metrics currently 0 (no users yet — deploy hasn't happened).

## Who owns what

- **You (El P)**: everything in MANUAL-TODO.md — accounts, domains, logos, legal, content
- **Claude (me)**: everything code-side, rubric evolution, content-generator quality, tests

## Next action

Open `MANUAL-TODO.md` → Block A.
