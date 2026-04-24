# Session Archive · 2026-04-23 · W0 Bootstrap

**Duration:** ~4h (single Claude Code session, pre-Phase-0)
**Outcome:** Rulepack repo bootstrapped end-to-end. Everything that can be coded without external accounts is done. Phase 0 W1 can start Friday 2026-04-25 as scheduled.

## What shipped

### Plan + memory + vault (repo-scope)
- `/home/el-p/.claude/plans/gut-wir-ind-vectorized-stallman.md` — full Faceless-Variant-A plan with D3-D10 applied
- `~/.claude/projects/-home-el-p-projects-rulepack/memory/` — separate memory for Rulepack (MEMORY.md + project_current_status + plan_reference + kill_gates + user_profile)
- `~/vault/02-Projects/Rulepack/` — separate vault folder with its own MOC
- NexoFlow sidehustle project cleaned of Rulepack references (D7 enforced)

### Rulepack repo `/home/el-p/projects/rulepack/`
- **Root scaffolding:** `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.gitignore`, `.prettierrc.json`, `.env.example`, `README.md`, `vercel.json`
- **CLAUDE.md + .claude/:**
  - 6 rules (project, security, frontend, backend, workflow, testing)
  - 3 commands (session-end, gate-check, content-batch)
  - 3 hooks (pre_commit_time_lock, pre_push_separation_check, post_tool_use_edit)
  - settings.json with sane defaults
- **FEATURES.md** — 12-feature spec with effect/how/KPIs per feature

### apps/web (Next.js 15 App Router)
- Landing (`/`), Review (`/review`), Result (`/r/[share_id]`), Quiz (`/quiz`), Pro (`/pro`), Kit detail (`/kits/[slug]`), About, Legal pages (privacy, terms, impressum, refunds)
- Components: WaitlistForm, PreOrderButton, ReviewForm, QuizForm, ScoreDisplay, FindingCard, LockedFindingCard, ShareButtons
- API routes: `/api/health`, `/api/waitlist`, `/api/review`, `/api/review/[id]/status`, `/api/quiz`, `/api/inngest`, `/api/webhooks/lemonsqueezy`, `/api/checkout/kit/[slug]`, `/api/v1/licenses/verify`, `/api/v1/telemetry`, `/api/og/score/[reviewId]`, `/api/cron/cleanup-uploads`
- Libs: `cn`, `inngest`, `rate-limit`, `turnstile`, `github`, `storage`, `quiz-tree`
- Inngest: `review.run` + `content.extract` functions
- Emails: order-confirm, install-checkin, review-unlock, pro-trial-reminder (React-Email)
- Vitest config + test aliases

### packages/
- `@rulepack/db` — typed clients (browser/server/service), `scoped(brandId)` multi-tenant helper with tests
- `@rulepack/content-pipeline` — LLM provider abstraction (Claude + OpenAI fallback), tracked wrapper with daily cost guard, rubric loader + system-prompt formatter, 3-pass review pipeline, evidence validator with tests
- `@rulepack/cli` — `rulepack` npm package with `install` command, license verification, tarball fetch + SHA256 verify, merge/overwrite/abort strategies, dry-run, telemetry opt-out

### packages/config/
- `rubric.yaml` — 50 checks across 8 categories (Phase 0 v0.1)
- `thresholds.yaml` — confidence gates, rate limits, cost caps, kill-gate mirrors, meta-angle flip
- `scheduling.yaml` — per-platform optimal slots with jitter
- `content-templates.yaml` — video hooks, OG cards, Twitter threads, LinkedIn posts, blog, reddit drafts, newsletter snippets

### supabase/
- `migrations/20260425000000_initial_schema.sql` — 18 tables, all with brand_id, proper indexes, RLS skeleton, update triggers
- `seed.sql` — 2 launch kits + 3 stub solutions
- `config.toml` — local dev config

### tests/
- 4 fixtures (`broken-security`, `broken-memory`, `broken-commands`, `broken-mcp`) with `expected.json`
- `tests/integration/rubric-contract.test.ts` — self-consistency + skipped LLM TPR harness

### .github/workflows/
- `ci.yml` — lint, typecheck, format-check, test, build
- `separation-check.yml` — blocks PRs that reference `/sidehustle/` or `NexoFlow`

### docs/
- `ACTIONS.md` — step-by-step user manual tasks (domain, accounts, legal) for W1
- `sessions/` — this session archive
- `idea-evolution-opus-2026-04-23.txt` — original 4h Opus session (moved from NexoFlow)

## What is intentionally NOT done

- **Video-pipeline** (Phase 1b, W7-W10)
- **Content-generators beyond Inngest skeletons** (W6 fill-in: gen.og, gen.twitter, gen.blog, gen.linkedin, gen.reddit)
- **Anonymization double-gate worker** (W5-W6 fill-in after rubric accuracy gate passes)
- **Dashboard for Pro users** (W10-W12)
- **Upload flow for .zip reviews** (W5)
- **Submagic + ElevenLabs + Remotion integrations** (W7)
- **TikTok/YouTube/LinkedIn publishers** (W7-W8)
- **Content-pipeline health feature flag enforcement** (W6)

## Kill-gate status

G0 deadline: 2026-05-08. Thresholds in `~/.claude/projects/-home-el-p-projects-rulepack/memory/kill_gates.md`.

## Decisions logged during this session

- D3: standalone side-hustle framing (no NexoFlow-skill-transfer narrative)
- D4: brand name = Rulepack (research returned YELLOW-verdict; domains rulepack.io/.dev free, .com at $1'695 on HugeDomains; GitHub/Instagram `rulepack` handles taken — use `rulepackhq`)
- D5: Security Baseline CHF 49 + Founder's OS CHF 89 as launch kits
- D7: full separation — new repo, new memory, new vault, CI separation check
- D8: Generic-TTS (no PVC); kill-gate video-view thresholds adjusted down (5000→3000 at G1, 1000→500 at G2)
- D9: long-form YouTube 1×/month starting month 2 is committed
- D10: meta-angle 70/30 phase 1, flip to 100% user-value content after 3 paying customers

## Learned mistakes (none this session — bootstrap only)

## Next session

User-side (Fr 25.04.2026):
1. Follow `docs/ACTIONS.md` blocks A-E: domains, social handles, logo, SaaS accounts, legal, dev-env, pre-sell deploy
2. Record + publish 3 warm-up shorts (YT/TikTok/IG/LinkedIn)
3. Post Reddit r/ClaudeAI value-post
4. Monitor waitlist + view counts daily until G0 (W2)

Claude-side (after user approves or requests changes):
- Fill in anonymization worker + content generators at W5-W6
- Wire Submagic/ElevenLabs/Remotion at W7
- Publish CLI package to npm once license API validated against real Lemon Squeezy data
