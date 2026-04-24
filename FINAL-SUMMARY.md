# Rulepack — W0 Extended Build, Final Summary

**Session dates:** 2026-04-23 bootstrap + 2026-04-24 extended push
**Total duration:** ~8h across two sessions (Claude Code, Opus 4.7)
**Build mode:** continuous, "keep coding until interrupted"

## By the numbers

| Metric | Value |
|---|---|
| Files in repo | 306 |
| Source lines (code + docs) | ~18,600 |
| TypeScript/TSX files | 155 |
| Pages (page.tsx) + API routes (route.ts) | 60 |
| React components | 16 |
| Inngest workers | 8 |
| Packages | 5 (db, content-pipeline, cli, config) + 2 kits |
| Test files | 26 |
| Markdown docs | 56 |
| SQL migrations | 5 |
| Config YAMLs | 6 |
| Rubric checks | 50 |
| Rubric fixture setups | 7 |
| Kit content files | 27 (across Security Baseline + Founder's OS) |

## Architecture in one paragraph

Next.js 15 App Router on Vercel Edge + Node, Supabase for Postgres/Auth/Storage, Inngest for async workers, Anthropic Claude (with OpenAI fallback) behind an `LLMProvider` abstraction. Every table carries `brand_id` and every query goes through `scoped(brandId)` — multi-tenant ready from day one. Reviews run in a 3-pass pipeline (Haiku inventory → Sonnet rubric → Opus ranking) with verbatim-evidence validation as an anti-hallucination gate. Consented reviews feed a content-generation pipeline (OG card, X thread, blog post, LinkedIn post, Reddit draft) behind a double-gate anonymization (regex + LLM judge). Content gets confidence-scored and either auto-publishes or hits a mobile swipe approval queue. Publishers target YouTube Shorts, X Brand, LinkedIn Company, and blog storage; TikTok and Instagram ship in Phase 1b. A weekly cron builds a newsletter draft from the week's activity.

## Key decisions baked in

- **Faceless brand.** No founder name, no face. Brand-voice only via ElevenLabs default voices (no PVC per D8).
- **Global-English first.** DACH localization is Phase 2.
- **Meta-angle (70/30) phase 1 only.** Flipped off after 3 paying customers.
- **Kill-gates are binary.** G0 (W2) · G-Acc (W5) · G-Pay (W9) · G1 (W12) · G2 (M6) · G3 (M9).
- **NexoFlow separation is mechanical.** Pre-commit hook blocks Mon-Wed daytime commits. Pre-push hook blocks anything touching `/sidehustle/`. CI enforces again.
- **Anti-Anthropic-Hedge.** LLMProvider interface with Claude + OpenAI; switchable per-call.
- **Cost guardrails.** TrackedLLM wrapper enforces daily/monthly caps. Rate-limiters on every CUD endpoint. Cron cleanup of old failed assets.
- **Privacy by default.** 7-day retention on uploaded code. Two-gate anonymization before content use. Self-service delete at `/r/:token/delete`.

## What's ready to ship

Everything code-side for Phase 0 Pre-Sell + Phase 1a MVP:
- Landing, review, result page, share flow
- Full shop: Security Baseline (CHF 49), Founder's OS (CHF 89), Pro subscription (CHF 19/mo)
- Magic-link auth, dashboard with 8 sub-pages, admin with 5 sub-pages
- Full content pipeline: review → extraction → generation → approval → publish → metrics
- CLI: `rulepack install`, `rulepack add`, `rulepack list`, `rulepack doctor`
- Two real kits with actual installable content
- 50-check rubric + 7 self-consistency fixtures
- Newsletter builder, metrics pull, cleanup crons
- Legal scaffolding (privacy, terms, refunds, impressum placeholders — iubenda fills them out)
- CI with quality gates + separation-check + config-validation

## What still needs YOUR hands (see MANUAL-TODO.md)

Everything that requires credentials, domains, social handles, logos, legal subscriptions, or manual content recording. 4-5h of Block A-F work before Fr 2026-04-25 to hit the G0 validation window.

## File-system landmarks

- `README.md` — start here
- `FEATURES.md` — 12-feature spec with effects + KPIs
- `MANUAL-TODO.md` — what you need to do personally
- `STATUS.md` — daily snapshot (update each morning)
- `WHATS-DONE.md` — flat checklist of everything shipped
- `docs/ARCHITECTURE.md` — system design
- `docs/OPERATIONS.md` — incident runbook
- `docs/ACTIONS.md` — W1 step-by-step guide
- `docs/DEV.md` — developer guide
- `docs/sessions/` — session archives

## What I want you to do next

1. Open `MANUAL-TODO.md`, start with Block A (brand sichern) — ~2h aktiv.
2. Block B (accounts) — ~1.5h aktiv, some wait time for LS KYC.
3. Block C (legal) — 30min + CHF 60.
4. Block D (dev env) — 30min.
5. Block E (deploy) — 1h.
6. Block F (warm-up content) — 2h (this is where G0 gets won or lost).

After G0 passes on 2026-05-08: I pick up W3 building.
After G0 fails: stop, recycle lessons back to NexoFlow.
