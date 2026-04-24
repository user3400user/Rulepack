# Rulepack — Project Rules

## Mission
Ship Rulepack to G0 Pre-Sell-Gate (2026-05-08) with: landing live, review-engine skeleton, 2 pre-orders, 100+ waitlist.

## Hard Constraints
- **NexoFlow separation absolute.** Zero code from `~/projects/sidehustle/`. Separate Anthropic workspace, separate billing, separate vault.
- **15h/Woche cap.** Mon-Wed daytime = NexoFlow lock. Work window: Fri-Sun + Tue/Thu evenings.
- **Faceless.** No founder name, no founder face, no personal social accounts tied to Rulepack. Brand `@rulepackhq` only.
- **Generic TTS (D8).** ElevenLabs Flash v2.5 default voice. No PVC. Compensation via stronger visual hooks, shorter videos (45-60s), higher volume (5-8 unique/week).
- **Kill-gates binding.** G0 W2 · G-Acc W5 · G-Pay W9 · G1 W12 · G2 W24 · G3 W36. Thresholds in `~/.claude/projects/-home-el-p-projects-rulepack/memory/kill_gates.md`.

## Tech Constraints
- **Stack:** Next.js 15 App Router · TypeScript strict · Supabase · Inngest · Remotion · ElevenLabs · Submagic · Lemon Squeezy · Resend · Plausible. See `CLAUDE.md`.
- **Multi-tenant ready from day one.** Every table has `brand_id`. Every query goes through the scoped helper (never raw `eq('...')`).
- **LLM provider abstraction.** `LLMProvider` interface; Claude impl for now, OpenAI fallback. No direct `new Anthropic()` outside the provider module.
- **No blocking calls in request path.** Reviews run via Inngest. API routes return 202 with job ID.

## Meta-Angle Policy (D10)
- Phase 1 only: 70% user-value content, 30% meta ("how we build Rulepack with Claude Code"). Tracked as `content_meta_ratio` in analytics.
- **Kill meta-content after first paying customer lands.** Flip feature flag `CONTENT_META_ENABLED=false` when `orders.status='paid'` count reaches 3.

## Code Quality
- TypeScript strict. No `any`. Explicit return types on exports.
- Zod schemas for every external input (API routes, webhooks, LLM output).
- Tests: Pipeline-core >80%, Review rubric contract-tests against 10 test setups.
- No comments explaining *what* — only *why*.
