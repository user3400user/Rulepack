# Session Archive · 2026-04-24 · Wave A + R8 audit + multi-session execution plan

Fifth Rulepack session, same date. Started post-`/session-end` of the prior session because user wanted to push the platform forward. Ended with a written multi-session execution plan so the next Claude can pick up cold and execute precisely.

## Scale

- Files modified/added this session: ~15
- Sub-agents spawned: 4 (3 Wave A content + 1 R8 review)
- Learned Mistakes captured: 2 new (now 12 total)

## What shipped

### Wave A (3 parallel agents — bound to 6-clause workflow.md sub-agent rule)

**A1: R7 HIGH content polish on `fix-content.ts`**
- 6 tautological verifySteps rewritten (RUL-04, RUL-06, RUL-07, RUL-08, CMD-04, CMD-05) — now use real `grep`/`wc`/`comm` commands grounded in each check's `evidence.rule`
- 22 missing `detectionNote` fields added (the 23 enriched entries minus RUL-01 which already had one) — matches the SEC/MEM voice
- Verify-before-claim was followed (agent ran the grep + reported counts)

**A2: 3 new MDX blog posts (in `supabase/seed-blog/blog/`)**
- `anatomy-of-a-good-claude-md.mdx` (1618 words, patterns/featured)
- `the-claude-hooks-cheatsheet.mdx` (1845 words, tutorial)
- `mcp-server-design-tradeoffs.mdx` (1990 words, deep-dive)
- Directory consolidation: moved the 3 prior fixtures into `seed-blog/blog/` so all 6 live in the same place (matching Storage prefix)

**A3: Bundle reduction (LazyMotion + landing client-section split)**
- Created `lazy-motion-provider.tsx` wrapping `LazyMotion features={domAnimation} strict`
- Rewrote `motion-section.tsx` to use `m.*` lazy primitives instead of `motion.*`
- Removed `'use client'` from 4 landing sections (how-it-works, value-props, kits-teaser, testimonials) — each now SSR with a thin RevealSection client leaf
- Wrapped landing in `<LazyMotionProvider>` in `app/page.tsx`
- Estimated bundle delta: ~20-28 KB gz off the landing route

### Main thread (parallel with agents)

- AP-* references added to `rubric.yaml` (with the fabricated "60-80% throughput waste" stat from AP-02 description dropped per R3 prior flag)
- Severity stripe colors moved from inline hex to `severity-*` Tailwind tokens (single source of truth in `tailwind.config.ts`)
- Related-fixes double-guard removed
- `motion-reduce:animate-none` added to all `animate-pulse` skeletons + `animate-spin` install-button (4 files)

### R8 audit — caught what the agents missed

R8 (quality-engineer with WebFetch on Claude Code docs) caught 3 CRITICAL fabrications in A2's blog posts that the agent's own self-check missed:

1. **`the-claude-hooks-cheatsheet.mdx`** — every hook example used fabricated `CLAUDE_TOOL_NAME` / `CLAUDE_TOOL_INPUT` / `CLAUDE_FILE_PATH` / `CLAUDE_STOP_REASON` / `CLAUDE_FILES_READ` / `CLAUDE_SESSION_DURATION` / `CLAUDE_COMPACT_TRIGGER` env vars. Real schema: hooks read JSON from stdin (`{session_id, transcript_path, cwd, hook_event_name, tool_name, tool_input, tool_response, ...}`). Every copy-pasted hook would have silently evaluated to empty.
2. **`mcp-server-design-tradeoffs.mdx`** — claimed `MCP_TOOL_TIMEOUT` env var exists alongside `MCP_TIMEOUT`. Only `MCP_TIMEOUT` is documented.
3. **`anatomy-of-a-good-claude-md.mdx`** — fabricated stat "3x more reliably" with no evidence.

Plus HIGH items: SSE-transport flagged as deprecated in current docs but post recommended it; "Six events" intro contradicted itself; "/install" still missing from another reference (cleared earlier).

### R8 fixes applied (manual — not delegated again because risk of fresh fabrication)

- `the-claude-hooks-cheatsheet.mdx` — full rewrite. Every hook example now reads JSON from stdin via `jq`. Fixed the matcher claim. Softened "around 83%" auto-compact threshold. Removed the "Six events" numbering contradiction.
- `mcp-server-design-tradeoffs.mdx` — dropped `MCP_TOOL_TIMEOUT` subsection, added SSE-deprecation note pointing to HTTP, reframed timeouts honestly ("per-tool-call timeouts live server-side").
- `anatomy-of-a-good-claude-md.mdx` — softened the fabricated "3x" stat to a non-quantitative correlation claim.
- MEM-06 leak found by A1: `business_metrics.md` example contained `CHF` + `MRR/CAC/LTV` (parent-project leak via SaaS metrics naming). Pivoted example to `engineering_metrics.md` with DORA metrics — more on-brand for dev audience.

### Workflow rule: clause 2 expanded

Schema-first clause now explicitly covers external APIs, CLIs, and config files — not just Supabase. Sources of truth in precedence: pasted schema → vendor docs WebFetch → project source. **Practical extension:** for any technical content shipping to public, the prompt MUST either paste the schema verbatim OR explicitly authorize WebFetch on the docs URL.

CLAUDE.md `## Rules` pointer line refreshed to keep workflow.md description accurate.

### 2 new Learned Mistakes in CLAUDE.md

- **AGENT-FABRICATED-CLAUDE-CODE-API** — agent invented hook env vars; real contract is JSON on stdin
- **AGENT-FABRICATED-MCP-ENV-VAR** — agent invented `MCP_TOOL_TIMEOUT`; only `MCP_TIMEOUT` exists

### Multi-session execution plan written

`docs/plans/multi-session-execution.md` — 200+ lines covering Sessions N+1 through W12 launch. Each session has wave plan + completion criteria + verification commands. Plan also encodes the verification-grep protocol that catches the 12 captured Learned-Mistake patterns.

## Decisions

- **Manual fix > re-delegate when risk of new fabrication is high.** R8 caught major fabrications; spawning ANOTHER content-rewrite agent would have risked introducing new ones. The hooks blog post was rewritten by hand using R8's docs-citations as ground truth.
- **Workflow rule extension is the durable fix.** The pattern is now established: agents fabricate Claude Code / MCP / Anthropic API identifiers when not given the docs. Clause 2 update plus the practical extension (WebFetch authorization) is the structural answer; CLAUDE.md Learned Mistakes capture the specific instances.
- **Multi-session plan beats per-session improvisation.** With 14 days to G0 deadline and 5+ sessions of work ahead, having a written plan that next-Claude can execute cold avoids re-planning each time.

## Learnings (meta — about how to work)

- **Verify-before-claim caught parent-leak but not API existence.** The agent's self-grep found "no NexoFlow", but didn't sanity-check `MCP_TOOL_TIMEOUT` against docs. Need to expand the verify-before-claim semantic for technical content to include "does this identifier exist in real docs".
- **Manual fix loop after agent: ~30 mins for 3 substantial fixes.** Cheaper than another agent + re-review when the fixes are well-defined by the reviewer.
- **R-N pattern with 1 consolidated reviewer (vs 4 specialized) is correct for small surfaces.** Last session used 4 reviewers for a big surface; this session 1 reviewer was sufficient and cheaper.
- **Image opt + landing splits = real perf win.** The bundle-reduction agent followed the spec exactly; the 4 sections that lost `'use client'` will save ~20-28 KB gz on landing route. Real measurable win.

## Verify-grep clean post-session

```bash
# All clean
grep -E -i "Session BETA|Session KAPPA|Phase 4|MOAT|NexoFlow|Treuhand|Schweiz|CHF|Swiss SME|toolPrefix|\"timeout\":|DACH|Kanzleien|sidehustle|Steuerberater|Bexio|DATEV"
grep -E "CLAUDE_TOOL_NAME|CLAUDE_TOOL_INPUT|CLAUDE_FILE_PATH|MCP_TOOL_TIMEOUT"
grep -E "/install\b" (in built-in references context)
```

## No commit

Repo still not git-initialized — user's MANUAL-TODO Block E. Archive + memory + vault + the new plan file are the canonical record.

## Next session entry-point

**Read `docs/plans/multi-session-execution.md` first.** Execute Session N+1 (solutions library batch 1 + rubric fixtures + perf opt). Falls back to N+1.5 if user-side Blocks B/C/D not done.
