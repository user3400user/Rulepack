# Rulepack — Workflow Rules

## Session Discipline
- `/compact` at ~50% context usage. Don't wait for auto-compact.
- `/clear` between distinct tasks.
- Session archive on `/session-end` → `docs/sessions/YYYY-MM-DD.md`.

## Parallel-by-default
- Research: always 2-3 agents in parallel when question spans multiple areas.
- Code review: spawn `self-review` agent in background after non-trivial edits.
- Example fan-out: W5 rubric iteration = `Explore` on 10 test setups in parallel → aggregate results.

## Commit Discipline
- Conventional Commits: `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `test:`.
- Rulepack time-lock: no commits Mon-Wed 06-18 CH time. Git pre-commit hook enforces (`.claude/hooks/pre_commit_time_lock.sh`).
- Separation check: pre-push hook blocks if diff touches `/home/el-p/projects/sidehustle/`.

## Sub-Agent Delegation (required patterns)
- **Review-rubric iteration** → spawn `quality-engineer` agent with 3 real setups as input.
- **Content-pipeline debugging** → `root-cause-analyst` with Inngest logs as context.
- **Feature implementation** → `Plan` agent first if >2h of work, else direct.

## Sub-Agent Prompt Requirements (ALL delegations — no exceptions)

Every prompt sent to a subagent MUST include the following clauses, verbatim or paraphrased:

### 1. No parent-project leak (D7 enforcement)
> "Do not reference concepts, phase names, session letters, milestone IDs, brand names, or terminology from outside this project. If you need an example placeholder (e.g. for a code snippet), invent a generic one. Specifically: no `Session ALPHA/BETA/…`, no `Phase 1/2/3/4`, no `Wk N` / `W6 Design-Partner`, no `MOAT + GTM`, no NexoFlow / sidehustle / Treuhand references."

Origin: 2026-04-24 Learned Mistake — the `/fixes` agent shipped verbatim NexoFlow terminology into public Rulepack copy, having pulled from the parent working directory's CLAUDE.md.

### 2. Schema-first, never infer field/column/flag names
> "For any external API, CLI, config file, or database query, list the exact identifiers you'll use BEFORE writing the example. Do not assume field/column/flag names from domain intuition. Sources of truth, in order of precedence: (a) the schema/docs URL pasted in the prompt, (b) the documented spec on the vendor's site (WebFetch it), (c) the project's own migrations/types/source. Never just write what 'sounds right'."

Origin: 2026-04-24 Learned Mistake (1st instance) — dashboard/kits/sitemap queries referenced `licenses.issued_at`, `reviews.source`, `kits.title`, etc. — none of which existed.
Origin (2nd instance, same day): blog post fabricated `CLAUDE_TOOL_NAME` / `CLAUDE_FILE_PATH` env vars (real Claude Code hook contract is JSON on stdin); fabricated `MCP_TOOL_TIMEOUT` env var (only `MCP_TIMEOUT` exists); fabricated `"timeout"` and `"toolPrefix"` JSON fields on MCP server entries (no such fields).
**Practical extension:** for any technical content shipping to public — blog posts, /fixes/ pages, docs — the prompt MUST either paste the schema/contract verbatim OR explicitly authorize WebFetch on the docs URL. Otherwise the agent will fabricate plausible-looking but wrong content.

### 3. Next 15 rendering-mode discipline
> "Pick exactly one of `export const dynamic = '...'` or `export const revalidate = N` per page, with a one-line comment explaining why. Setting both silently drops the revalidate — Next picks `force-dynamic`."

### 4. Report format
> "When done, send back a ≤150-word summary listing: files created/modified, key technical choices, any outstanding TODO. No spec restatement, no praise."

### 5. Edit boundaries
> "Only edit the paths listed above. Do NOT modify `package.json`, `layout.tsx`, `sitemap.ts`, or any file outside the stated scope, unless the prompt explicitly authorises it."

### 6. Verify-before-claim
> "Before reporting any quantitative or absolute claim ('all N entries covered', 'no parent leak', 'every page has X'), run the verification command yourself (grep, count, structural check). Include the verification command and its output in your report. Do not rely on the main agent to spot-check."

Origin: 2026-04-24 — the `/fixes` agent claimed "no parent-leak" without grep-verifying; the main agent had to re-check and caught the leak. The content-depth agent (later same day) claimed "all 50 pages covered" — turned out true, but only because the main agent grep-counted to confirm. Self-verification is faster end-to-end and catches what the agent itself can fix in the same context.

These six clauses are non-negotiable. If a subagent ships output that violates them, fix + append to `CLAUDE.md` Learned Mistakes with the specific rule that failed.

## Strategic Checkpoints
Before committing to:
- A new Content-Pipeline generator: validate against FEATURES.md `F3`.
- A new kit beyond the planned 2: validate against `FEATURES.md` kit-criteria.
- Any third-party API addition: validate cost against `ANTHROPIC_DAILY_CAP_USD` budget.
- Any feature that unlocks before its gate: stop, reconsider.

## Kill-Gate Checks
Weekly Sunday review (30min max):
- Spend (Anthropic + Lemon Squeezy + tools) vs. phase cap
- Hours logged vs. 15h/week cap
- Content-pipeline output vs. target (5-8 unique/week)
- Waitlist growth rate
- Next-gate distance

If any metric is red → scope cut the next week, not "try harder".

## Meta-Angle Flag (D10 enforcement)
- `content_meta_ratio` tracked per content asset.
- When paying customer count reaches 3 → auto-flip feature flag `CONTENT_META_ENABLED=false`.
- All `meta`-tagged content seeds after flip get auto-discarded.
