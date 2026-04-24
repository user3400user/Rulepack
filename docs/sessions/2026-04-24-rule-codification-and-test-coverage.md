# Session Archive · 2026-04-24 · Rule codification + test coverage + R6/R7 review

Fourth Rulepack session, same day. The previous session ended with the platform-polish + R1-R5 review pass; this one was opened with `/session-start` (auto mode) and applied the next-action list: codify the no-parent-leak rule, run a content-depth pass on the 22 thin /fixes pages, write tests for the libs built earlier today, then run R6+R7 review and apply fixes.

## Scale

- Files modified/added this session: ~10
- LOC added: ~1500 (mostly fix-content enrichment + 5 test files)
- New tests: 5 files (~120 assertions)
- Sub-agents spawned: 3 (1 content + 2 review)

## What shipped

### 1. Rule codification — the no-parent-leak fix

Previous session had a CRITICAL D7 separation violation: the /fixes content-depth agent shipped verbatim NexoFlow terminology ("Session BETA/KAPPA", "Phase 4 — MOAT + GTM", "W6 Design-Partner LIVE"). Codified the fix as a binding rule for ALL future agent delegations.

Added new section "Sub-Agent Prompt Requirements" to `.claude/rules/workflow.md` with **6 binding clauses** every prompt must include:

1. **No parent-project leak** — explicit term-list of forbidden references
2. **Schema-first** — never infer column/field names; paste the documented schema inline
3. **Next 15 rendering-mode discipline** — pick exactly one of `dynamic` or `revalidate`
4. **Report format** — ≤150 words, files + choices + TODOs
5. **Edit boundaries** — only paths listed in prompt; no shared-file modifications
6. **Verify-before-claim** — run grep/count/structural check yourself, include the verification command + output in the report

CLAUDE.md `## Rules` pointer line refreshed to mention the 6 clauses.

### 2. Content-depth pass — all 50 /fixes pages now have diffs

Spawned a `technical-writer` agent against `apps/web/src/components/fixes/fix-content.ts`. The new workflow.md clauses were inlined verbatim in the prompt. Agent enriched 23 checks (the 18 explicit + 5 adjacent gaps it discovered: HOK-05, HOK-07, SET-02, SET-03, AP-01).

After the pass: every one of the 50 rubric checks has `beforeCode + afterCode + codeLang + codeContextPath`. Verified via grep (50/50). The no-parent-leak clause held — verified by grep for `Session ALPHA-OMEGA`, `Phase [1-9]`, `MOAT`, `NexoFlow`. Zero hits.

### 3. Library test coverage

5 new/expanded test files for the lib code shipped earlier in the day:

- `lib/seo.test.ts` — 30+ assertions across siteUrl / canonical / pageMetadata / 6 schema builders
- `lib/fixes-data.test.ts` — all 50 checks load, slugs unique, category coverage, severity sort, defensive empty-category branch
- `lib/mdx.test.ts` — splitFrontmatter / parseFrontmatter / normaliseFrontmatter / slugifyHeading / extractHeadings (incl. fence-awareness with negative assertion) / parsePostMeta
- `lib/quiz-tree.test.ts` (expanded) — all 6 archetypes covered, archetypeShareText custom siteUrl
- `api/og/score/[reviewId]/_shared.test.ts` — stableHash determinism, template-pick distribution across 300 IDs, dimensionsFor / colorForScore / scoreLabel / severityColor

### 4. R6 + R7 review pass

Spawned 2 specialized reviewers in parallel against this session's deltas. Findings + applied fixes:

**R6 (test correctness) — CRITICAL/HIGH applied:**
- `seo.test.ts` had hardcoded `https://rulepack.io/...` URLs — brittle to module-import env capture timing. Rewrote to use `siteUrl('/')` as runtime ROOT const and template URLs as `${ROOT}/path`.
- `mdx.test.ts` fence-aware test asserted the positives but missed the negative assertion. Added `expect(texts).not.toContain('Fake heading in code')` so a regex-only regression would fail loudly.
- `fixes-data.test.ts` had a test titled "returns empty array for a category with no hits (defensive)" that actually asserted the OPPOSITE (a populated category returns hits). Rewrote with forced-cast fake category to actually exercise the defensive branch.

**R7 (content correctness) — CRITICAL applied:**
- **MCP-02 fabricated `"timeout": 30000`** as a JSON field — doesn't exist in Claude Code. Real way: `MCP_TIMEOUT` + `MCP_TOOL_TIMEOUT` env vars. Rewrote.
- **MCP-04 fabricated `"toolPrefix": "gh_"`** field doesn't exist. Rewrote with real disambiguation strategies (drop / `disabledMcpjsonServers` / fork-and-rename).
- **CMD-03 wrong `/install` built-in** — real built-ins are `/install-github-app` and `/install-slack-app`. Removed from both `fix-content.ts` AND `rubric.yaml` description.
- **SEC-05 (shipped earlier)** had the same fabricated `"timeout": 30000` — fixed with comment pointing to MCP-02 for the env-var pattern.
- **RUL-02 verifyStep** had broken backtick escape (`grep -L "\\\`\\\`\\\`"`) that wouldn't run as written. Simplified to `grep -L '```'`.
- HOK-05 — agent flagged the hooks schema as "drifted" but it's actually correct per Claude Code docs. Skipped (agent over-reach).

Verified clean post-fixes via grep: no `toolPrefix`, no `/install` built-in mentions, no fabricated `"timeout": 30000` in any MCP block, no broken backtick escapes.

## Decisions

- **Rule-codification beats per-prompt vigilance.** When a failure mode is structural (agents inheriting from parent CLAUDE.md, agents fabricating schemas), the durable fix is to codify the constraint into rules that every future delegation inherits, not to remember to mention it in each prompt.
- **Multi-dimensional review remains valuable even with strong rules.** R7 caught factually wrong examples (fabricated MCP fields, wrong `/install` built-in) that the agent's own self-check would never have caught. Rules prevent leak; reviews catch fabrication.
- **Schema-first applies to ALL config files**, not just Supabase. Extended the workflow.md clause-2 origin note to include settings.json / .mcp.json / hooks JSON.

## Learnings (meta — about how to work, not about the code)

- **Agent over-delivered usefully under "+ a few adjacent" clause.** Asked for 18 explicit checks; agent caught 5 adjacent gaps. The pattern: invite scope-expansion when the deeper bug is "everything that matches X".
- **Test-titled-but-tested-the-opposite is real.** Defensive tests need forced-fake input to actually exercise the branch — using a populated real category passes by accident, not by design.
- **Brittle-URL-assert pattern.** Modules that capture env-derived constants at import time need tests that capture the constant once at runtime and template from there.
- **Agents fabricate schemas.** Even with a strong "don't make things up" implication, agents will invent plausible-looking config fields (`"timeout"`, `"toolPrefix"`) that don't exist. Schema-first must be enforced at prompt-paste-time, not just hoped for.

## Learned Mistakes added to CLAUDE.md (5)

1. AGENT-FABRICATED-SCHEMA — agent invented MCP fields that don't exist
2. AGENT-FAKE-BUILTIN — agent listed `/install` as a Claude Code built-in
3. TEST-ASSERTION-MISLABEL — test title lied about what it tested
4. BRITTLE-URL-ASSERT — module-level captured constants need test-side resilience
5. (the schema-first rule extension is captured in the AGENT-FABRICATED-SCHEMA entry)

## No commit

Repo still not git-initialized — user's MANUAL-TODO Block E. This archive + memory + vault are the canonical record.

## Next session priorities (per project_current_status.md)

1. Either git-init with user approval or wait for Block E
2. R7 HIGH leftovers: tautological verifySteps in 6 entries; missing `detectionNote` consistency; depth variance vs shipped SEC/MEM
3. Real-content blog seeding for SEO ranking pressure
4. Add `references` to AP-* checks (cross-link external docs)
5. R5 MEDIUM polish (severity-icon contrast, evidence-rule monospace, related-fixes dedup)
6. R2 leftover MEDIUMs (prefers-reduced-motion global audit)
