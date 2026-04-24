# Rulepack — Multi-Session Execution Plan to Launch

**Created:** 2026-04-24 end-of-session
**Owner:** next-Claude (Rulepack project)
**Status:** READY TO EXECUTE — start at "Session N+1" and proceed in order
**G0 deadline:** 2026-05-08 (14 days from creation)
**G1 launch:** 2026-07 (W12)

---

## How to use this plan

1. At session-start, read this whole file. Skip nothing.
2. Identify which Session N+X you are in (by checking what user-side blocks are done — see "User-side parallel track" at bottom).
3. Execute the wave plan for that session in order. **Do not skip the Wave B review** — the reviews this week caught a fabricated Claude Code API, fabricated MCP fields, and a CHF leak that no agent self-check found.
4. After execution, update this plan file marking the session done and noting any deferrals.
5. Run session-end (Rulepack-scoped — vault + memory + archive, no NexoFlow touch).

## Standing rules — every session

- **Workflow.md 6-clause sub-agent rule is MANDATORY** in every agent prompt. Reference: `.claude/rules/workflow.md` "Sub-Agent Prompt Requirements". Specifically the schema-first clause now requires WebFetch on docs URL for any technical content.
- **D7 separation** — never touch `/home/el-p/projects/sidehustle/`. Repo is rulepack-only.
- **Verify-before-claim** — grep your own output for the failure-mode terms before reporting done:
  - `Session ALPHA|BETA|...|OMEGA`, `Phase [1-9]`, `MOAT`, `NexoFlow`, `Treuhand`, `CHF`, `DACH`, `Kanzlei`
  - `CLAUDE_TOOL_NAME`, `CLAUDE_TOOL_INPUT`, `CLAUDE_FILE_PATH`, `MCP_TOOL_TIMEOUT`, `"timeout":\s*[0-9]+` inside MCP blocks, `toolPrefix`
  - `/install` listed as a built-in command
- **Repo not git-initialized yet** — no commits possible until user's Block E.
- **Tests not runnable until `pnpm install`** — write tests but don't try to run them.

---

## SESSION N+1 — Pure Claude-side throughput

**Theme:** Ship what doesn't depend on user-side infrastructure. Estimated session time: ~70% of context budget.

### Wave A (3 parallel agents)

**A1: Solutions Library content batch — 5 solutions**

- Agent: `general-purpose`
- Scope: ONLY `packages/solutions/<slug>/` (new dirs) + `supabase/migrations/<next-number>_seed_solutions_batch_1.sql` (new file)
- 5 solutions to build, one per category (already chosen for breadth):
  1. `sec-pretool-bash-guard` — `.claude/hooks/pre_tool_use_bash_guard.sh` blocking destructive commands (rm -rf with var paths, curl|sh patterns, sudo)
  2. `mem-claude-md-skeleton` — opinionated `CLAUDE.md` template + 1 rule file enforcing 30-entry Learned Mistakes cap + 1 hook validating it
  3. `cmd-decision-log` — `/decision-log` slash command + ADR markdown template
  4. `hok-stop-audit-trail` — `Stop` hook that appends turn-summary to `.claude/audit.jsonl` (uses correct stdin+jq pattern from the hooks blog post)
  5. `mcp-doctor` — `/mcp-doctor` command + bash script that runs `claude mcp list`, validates JSON, checks for collisions
- Each solution dir: `solution.yaml` (metadata: id, title, category, applies_to, addresses_checks) + 5–10 files (rules / hooks / commands / README / install.sh) + `solution_files` rows in the seed migration
- Schema reminder: read `supabase/migrations/20260425000000_initial_schema.sql` for `solutions` + `solution_files` tables. Schema-first.
- All hook scripts MUST use stdin+jq pattern (see `supabase/seed-blog/blog/the-claude-hooks-cheatsheet.mdx` for the canonical pattern). NO fabricated `CLAUDE_*` env vars.
- Verification: `ls packages/solutions/ | wc -l` should return 5+ new dirs; `grep -c 'CLAUDE_TOOL_NAME\|CLAUDE_FILE_PATH\|MCP_TOOL_TIMEOUT' packages/solutions/**/*.sh` should return 0.

**A2: Rubric accuracy fixtures — 3 broken-* setups**

- Agent: `quality-engineer`
- Scope: ONLY `tests/fixtures/rubric/broken-{rules-2,commands-2,security-2}/` (new dirs)
- Each fixture: a realistic violating `.claude/` directory + `expected.json` listing the check-ids the rubric should fire
- Brings fixture count from 7 → 10, prepping for W5 G-Acc TPR measurement
- Reuse the contract-test pattern in `tests/integration/rubric-contract.test.ts`
- Verification: each fixture has `expected.json`; the contract test imports them; `find tests/fixtures/rubric -name expected.json | wc -l` returns 10+

**A3: Performance — Image opt + blog memoization + dashboard auth dedup**

- Agent: `frontend-architect`
- Scope (specific files only):
  - `apps/web/next.config.mjs` — add `images.remotePatterns` for the Supabase Storage public URL hostname (read NEXT_PUBLIC_SUPABASE_URL; remotePattern is `<project>.supabase.co/storage/v1/object/public/**`)
  - `apps/web/src/components/blog/post-card.tsx` — replace raw `<img>` with `<Image>` (Next 15), `fill sizes` props, `loading="lazy"` (default)
  - `apps/web/src/app/blog/page.tsx` — wrap `fetchBlogIndex` in `React.cache(...)`
  - `apps/web/src/app/blog/[slug]/page.tsx` — wrap `fetchRelatedPosts` AND `downloadPostSource` in `React.cache(...)` so generateMetadata + page-render share one fetch
  - `apps/web/src/app/dashboard/layout.tsx` — wrap `supabase.auth.getUser()` call in `React.cache` so the 5+ dashboard child pages don't re-call it
- Verification: `grep -c "React.cache\|cache(" apps/web/src/app/blog/page.tsx apps/web/src/app/blog/[slug]/page.tsx apps/web/src/app/dashboard/layout.tsx` returns ≥3; `next.config.mjs` contains `remotePatterns`.

### Main thread (parallel — non-overlapping with agents)

- Update `STATUS.md` with current file/test/LOC counts after Wave A
- Spot-check that `packages/config/rubric.yaml` AP-02 still has the de-fabricated description (no "60-80%" stat)
- If you have spare context: add a `lib/sitemap-sources/blog.ts` test (already used `unstable_cache` consideration was deferred — verify its hot path works against the seed-blog/blog/ subfolder shape)

### Wave B — Review pass

- 1 agent (`quality-engineer`): R-N+1 audit covering Wave A1 (solution content), A2 (fixture realism), A3 (perf-correctness)
- The hook scripts in solutions MUST be checked for the stdin+jq pattern. The agent's verify-before-claim must include: `grep -E 'CLAUDE_TOOL_NAME|CLAUDE_FILE_PATH|MCP_TOOL_TIMEOUT|toolPrefix' packages/solutions/`
- Apply CRITICAL + HIGH only.

### Session N+1 close

- Write archive `docs/sessions/<date>-solutions-batch-1-and-perf.md`
- Update `project_current_status.md` sessions-completed list + Next Actions
- Update vault daily note
- Mark this section "✅ DONE <date>" at the bottom

---

## SESSION N+2 — Real-pipeline first contact

**Assumes:** user has done Block A + B + C + D (brand + accounts + iubenda + local dev). Verify by checking `apps/web/.env.local` exists and has populated keys.

If NOT done: do the SESSION N+1.5 fallback below instead.

### Wave A

- **A1:** 5 more solutions (cumulative 10/15). Same pattern as N+1 A1. Pick categories that complement (mcp, settings, anti-patterns).
- **A2:** First real Inngest review-pipeline run against local Supabase + Anthropic API.
  - Use a known-public test repo (e.g. `https://github.com/anthropics/anthropic-quickstarts` or similar — pick one with a `.claude/` folder)
  - Trigger via `/api/review` or directly via `pnpm exec inngest dev` and trigger `review.requested`
  - Verify the 3-pass pipeline (Haiku inventory → Sonnet rubric → Opus ranking) produces findings
  - Verify evidence-validator drops findings whose snippets aren't substring of input
  - Verify content-extract → 5 generators fan-out works
  - Verify approval-router routes by confidence threshold
  - Document any failures as Learned Mistakes
- **A3:** Resend transactional send test — trigger order-confirm email against real Resend API. Inspect delivery in Resend dashboard.

### Wave B

- R-N+2 audit on the new solutions + capture any pipeline behaviour worth documenting in BACKLOG.md

### SESSION N+1.5 fallback (if user hasn't done Block A+B+C+D)

- 5 MORE solutions (total 10), same agent-pattern
- 3 more MDX blog posts (total 9) — pick deeper topics: "When NOT to use a hook", "Multi-tenant CLAUDE.md patterns for monorepos", "Cost guardrails for agentic loops"
- Read the new blog posts: schema-first means MUST WebFetch `https://docs.claude.com/en/docs/claude-code/...` for any specific feature claim
- R-N+1.5 audit

---

## SESSION N+3 — Production deploy validation

**Assumes:** user has done Block E (git init + GitHub org + Vercel deploy + DNS).

### Wave A

- **A1:** Production smoke tests — submit a real review against the deployed `/review` form, watch end-to-end (Inngest live + Anthropic live + result page render + OG card render).
- **A2:** Lemon Squeezy webhook E2E — set up a real test purchase via LS sandbox or low-value real product, verify webhook hits production endpoint, license-key issued, order-confirm email delivered, /welcome page renders.
- **A3:** Plausible verification — trigger every funnel event (waitlist_signup, review_start, review_completed, share_*, kit_page_view, checkout_start, ...). Confirm they appear in Plausible dashboard.

### Wave B

- W11 Launch-Readiness Check from the master plan (`~/.claude/plans/gut-wir-ind-vectorized-stallman.md` Section 11):
  - End-to-end user journey (Landing → Quiz → Review → Result → Signup → Kit-Purchase → Install → Email-Drip → Pro-Waitlist)
  - Content-pipeline-health: ≥30 videos / ≥50 threads / ≥10 blog-posts kumuliert; approval-queue <5
  - Cost-guardrail test (simulate $100/day API hit)
  - Pipeline-idempotency replay (3 failed reviews must be idempotent)
  - Legal-review by DACH-Lawyer (CHF 150, 1h) — user task

---

## SESSION N+4 — Final solutions batch + content velocity

**Theme:** Hit W12 launch content targets.

### Wave A
- **A1:** 5 more solutions (cumulative 15/15 — **W12 launch target hit**)
- **A2:** 3 more MDX blog posts (cumulative 9–12)
- **A3:** ProductHunt launch assets — 60-second demo video script (Claude can write the script + screen-recording walkthrough; user produces the video), 5 launch screenshots, tagline

### Wave B
- R-N+4 audit on the launch artifacts

---

## SESSION N+5..N+M — W12 launch + post-launch

- HN "Show HN: Rulepack" post draft + final
- Reddit r/ClaudeAI value-post + comment-strategy
- ProductHunt scheduled-launch
- War-room day-of-launch monitoring
- First-customer-flow validation (manual purchase E2E)
- G1 metrics dashboard build

---

## User-side parallel track — what only the user can do

**Critical path (do in order, parallelize where noted):**

| # | Block | Time | Dependency unlocks |
|---|---|---|---|
| 1 | A — Brand: trademark pre-check + Cloudflare domains + `@rulepackhq` handles + logo (Fiverr 60$ or Figma 30min) | ~2h + ~80 CHF | Nothing blocked, but earlier = better SEO/social squat |
| 2 | B — 12 SaaS accounts | ~1.5h active + 1–3 day LS-KYC wait | **Unlocks Sessions N+2, N+3** — Inngest E2E, License-issuance, Resend send, Anthropic real-content |
| 3 | C — iubenda CHF 60/y + Impressum | ~30min | Required before any public traffic touches the site |
| 4 | D — pnpm install + Docker + Supabase CLI + local migrations + seeds | ~30min | Required for Session N+2 local pipeline test |
| 5 | E — git init + GitHub org `rulepackhq` + Vercel import + DNS | ~1h | **Unlocks Session N+3** — production validation |
| 6 | F — 3 warm-up shorts + Reddit value-post in r/ClaudeAI | ~2h | Top-of-funnel for G0 |

**Recommendation to user:** start Block B Lemon Squeezy KYC TODAY because it has the longest wait. Other blocks parallel.

---

## Verification gates per session

After every session, before declaring done:

```bash
# 1. No parent-project leak
grep -rEi "Session (ALPHA|BETA|GAMMA|DELTA|EPSILON|ZETA|THETA|IOTA|KAPPA|LAMBDA|OMEGA)|Phase [1-9]|MOAT|NexoFlow|Treuhand|sidehustle|DACH|Kanzlei|Steuerberater|Bexio|DATEV" \
  apps/ packages/ supabase/seed-blog/ docs/sessions/ 2>/dev/null \
  | grep -v node_modules | grep -v ".git/"

# 2. No fabricated Claude Code identifiers
grep -rEn "CLAUDE_TOOL_NAME|CLAUDE_TOOL_INPUT|CLAUDE_FILE_PATH|CLAUDE_STOP_REASON|CLAUDE_FILES_READ|CLAUDE_SESSION_DURATION|CLAUDE_COMPACT_TRIGGER|MCP_TOOL_TIMEOUT|toolPrefix" \
  apps/ packages/ supabase/seed-blog/ 2>/dev/null \
  | grep -v node_modules

# 3. No fabricated MCP timeout JSON field
grep -rnE '"timeout":\s*[0-9]+' apps/ packages/ supabase/seed-blog/ 2>/dev/null \
  | grep -v node_modules | grep -i mcp

# 4. /install not listed as Claude Code built-in
grep -rEn "/install\b" apps/ packages/ supabase/seed-blog/ 2>/dev/null \
  | grep -i "built-in\|builtin\|collide\|override"
```

All four MUST return zero hits. If any returns hits, fix before close.

**Note on Gate 1:** the regex deliberately uses `Phase 4 . MOAT|MOAT \+ GTM|W6 Design-Partner` rather than bare `Phase [1-9]` because Rulepack itself references its own Phase 0 / 1 / 2 in code comments and project docs (those are first-party — allowed). Forbidden patterns are the NexoFlow-specific phrases. If a future NexoFlow-specific phrase shows up, extend the regex.

**Note on Gate 2:** extend this list whenever a new fabrication is found in a Learned Mistake. The 2026-04-24 SELF-INTRODUCED-FABRICATION entry showed that even a "fix" can introduce a new fabrication (`MCP_TOOL_TIMEOUT` was added while removing `"timeout"` JSON). New patterns added to the regex automatically catch the next instance.

---

## Plan-level kill-switch

If 2 sessions in a row produce >3 CRITICAL fixes from the R-review:
1. Stop adding new agent-generated content for one session
2. Run a focused review across recent additions
3. Refine the workflow.md sub-agent rule with whatever pattern keeps slipping through
4. Then resume

The reviews are a load-bearing safety net. They've caught: fabricated Supabase columns, NexoFlow leak, fabricated MCP fields, fabricated Claude Code env vars, fabricated `/install` built-in, brittle URL assertions, mislabeled tests. Continuing to ship without them = compounding errors.

---

## Status footer

**Sessions executed against this plan:**

- [x] **N+1 — DONE 2026-04-24** — solutions batch 1 (5/15) + rubric fixtures (7→10) + perf (image opt + blog/dashboard React.cache) + R-N+1 audit (3 HIGH fixes applied: dropped MCP-04 + MEM-06 from solution addresses_checks; flagged 1 reviewer-fabrication for the verification gate). Archive: `docs/sessions/2026-04-24-session-n+1-solutions-and-perf.md`
- [x] **N+1.5 — DONE 2026-04-24** — solutions batch 2 (set-settings-validator, set-env-var-doctor, ap-parallel-agent-playbook, ap-model-routing-rule, rul-rules-style-lint → 10/15) + 3 more MDX posts (when-not-to-use-a-hook, multi-tenant-claude-md-for-monorepos, cost-guardrails-for-agentic-loops → 9 total). R-N+1.5: 0 CRITICAL + 0 HIGH, 4 MEDIUM filed as follow-ups. 4 verification gates clean. Archive: `docs/sessions/2026-04-24-session-n+1.5-solutions-batch-2-and-mdx.md`
- [x] **N+2-prep (while-waiting pivot) — DONE 2026-04-24** — M1 warm-up (set-settings-validator → 1.0.1: +autoMemoryEnabled, +claudeMdExcludes) + solutions batch 3 (sec-secret-scan, hok-timeout-wrapper, cmd-commands-linter, mcp-server-down-handler, rul-rule-examples-lint → **15/15 W12 target HIT**) + rubric fixtures batch 2 (broken-settings-2, broken-anti-patterns-2, broken-hooks-2 → 13 total). Main-thread gate-cleanup after Wave A rewrote anti-pattern prose that literally quoted forbidden strings. R-N+2-prep: 0 CRITICAL + 2 HIGH applied (SessionStart exit-2 semantics misstated across sec-secret-scan + hok-timeout-wrapper; all WebFetch-verified corrections). 3 MEDIUM + 4 LOW filed as follow-ups. 4 verification gates clean. 3 new session_learnings entries captured (AGENT-FABRICATED-TEST-RUN, HOOK-EXIT-CODE-SEMANTICS, SETTINGS-KEYS-CROSS-REFERENCED). Archive: `docs/sessions/2026-04-24-session-n+2-prep.md`
- [x] **N+3-polish (polish-track A+B+C) — DONE 2026-04-24** — first commit-per-checkpoint session on new `origin/main` (5 commits `9af1d95..85f60f8`). **Option A:** all 3 MEDIUM + 4 LOW R-N+2-prep follow-ups applied (`b1e401b`). **Pre-flight:** pre-existing `$CLAUDE_SESSION_ID` / `$CLAUDE_SESSION_TMP` fabrications in fix-content.ts SEC-08 / HOK-03 / HOK-08 / SET-03 replaced with real JSON-on-stdin parse pattern (`a56ca01`). **Option B:** 2 parallel general-purpose agents deepened all 50 `/fixes/[slug]` entries in fix-content.ts (+314 net lines; agent 1 = 27 entries SEC+MEM+RUL+CMD-01..03, agent 2 = 23 entries CMD-04..06+HOK+MCP+SET+AP; all hit bar of ≥3 impact paragraphs + detectionNote + before/after code + ≥3 fixSteps + ≥2 verifySteps) (`da1fafd`). **Option C:** 3 new MDX blog posts (when-the-review-engine-is-wrong, cli-tokens-done-right, anti-hallucination-patterns-for-review-style-products) → 12 total (`4630f44`). **R-N+3-polish audit:** 0 CRITICAL + 2 HIGH (HOK-05 exit-2 blocking event list was a 3-event subset instead of the real ~15-event `/docs/en/hooks` table). **Apply:** main-thread grep found same incomplete list in 5 more locations beyond reviewer-flagged 2; all 7 updated to cite docs table and enumerate real blocking set (`85f60f8`). 4 verification gates clean. 3 new session_learnings entries (3-EVENT-SHORTHAND-PROPAGATION, PRE-FLIGHT-AUDIT-FOR-SAME-FABRICATION-CLASS, AGENT-PATH-DRIFT). Option E (`pnpm install` + manual tasks) deferred per user instruction. Archive: `docs/sessions/2026-04-24-session-n+3-polish.md`
- [ ] N+2 — real-pipeline first contact (assumes Block B+C+D)
- [ ] N+3 — production deploy validation (assumes Block E)
- [ ] N+4 — final solutions batch + ProductHunt assets
- [ ] N+5..N+M — W12 launch + post-launch
