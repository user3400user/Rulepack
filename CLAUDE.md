# Rulepack — Faceless Claude-Code-Setup-Shop

## What is this
Ein globaler Digital-Shop für Claude-Code-Setups (Starter-Kits + Pro-Subscription mit Lösungs-Bibliothek) + eine Review-Engine als Akquise-Hook. Faceless — kein Founder-Gesicht, kein persönlicher Name, Brand-only. Distribution über Short-Form-Video (YouTube Shorts primär, TikTok/IG Cross-Post, LinkedIn Company) plus programmatic SEO.

**Positioning:** "Find the 10 issues in your Claude Code setup — before your team does."

**Separation:** Dieses Projekt ist **vollständig isoliert** von NexoFlow. Kein Code-Share, kein Stack-Overlap, keine Daten-Pfade zwischen den Projekten. NexoFlow lebt in `/home/el-p/projects/sidehustle/`.

## Stack (Phase 1 MVP)
- **Frontend:** Next.js 15 App Router / TypeScript / Tailwind / shadcn/ui
- **Backend:** Vercel Edge Functions + Route Handlers (KEIN FastAPI — Separation zu NexoFlow)
- **DB + Auth + Storage:** Supabase (Postgres + Auth + Storage + Realtime)
- **Payment:** Lemon Squeezy (Merchant of Record — VAT/MwSt global automatisch)
- **LLM:** Claude API direkt (Sonnet 4.6 Multi-Pass mit Prompt-Caching), OpenAI als Fallback-Provider
- **Pipeline Orchestration:** Inngest (event-driven, step-functions)
- **Video-Gen:** Remotion + Remotion Lambda (programmatic React)
- **TTS:** ElevenLabs Flash v2.5 (Generic-Brand-Voice, KEIN Voice-Clone — D8 decision)
- **Caption/Subtitle:** Submagic Business API
- **Image/OG-Cards:** Satori (Vercel OG) — deterministic templates
- **Email:** Resend
- **Analytics:** Plausible (privacy-friendly, DSGVO-konform)
- **CDN:** Cloudflare R2 + Stream

## Produkt-Struktur
1. **Free Review** — Upload `.claude/`-Zip oder GitHub-URL, Multi-Pass AI-Analyse, Top-3 Findings mit Fix, 5-9 weitere hinter Pro
2. **Starter-Kits (One-Time):**
   - Security Baseline — CHF 49 (Launch-Kit #1)
   - Founder's OS — CHF 89 (Launch-Kit #2)
   - Lifetime Minor/Patch-Updates, 30 Tage Pro-Trial inklusive
3. **Pro Subscription** — CHF 19/mo (Launch-Week "$15"-Promo). Zugang zur Lösungs-Bibliothek (40 Solutions Launch → 80 Monat 6), unlimited Reviews mit vollen Lösungen, wöchentliche Pipeline-Updates, Newsletter, Discord (Phase 2)
4. **Marketplace (Phase 2)** — Third-Party-Creator listen eigene Niche-Setups, 25% Kommission (Trigger-Metriken: siehe Plan)

## Distribution (Faceless)
- **Content-Pipeline:** Review-Output → Auto-Generierung von Video + OG-Card + X-Thread + Blog-Post + Reddit-Draft + Result-Page
- **Primär-Kanäle:** YouTube Shorts (primär), X-Brand-Account, Blog-SEO
- **Sekundär:** TikTok (Cross-Post Draft-Push-Workflow), Instagram Reels, LinkedIn Company-Page
- **Meta-Angle (Phase 1 only, 70/30-Split):** Rulepack zeigt teilweise wie eigene Pipeline mit Claude Code gebaut wird — entfernt nach ersten zahlenden Kunden (D10 decision)
- **Long-Form-Anchor:** 1× 10-15min YouTube-Tutorial pro Monat ab Monat 2 (D9 decision)
- **Creator-Affiliates:** ab Monat 4, 30% Recurring + 40% One-Time

## Rules (loaded from `.claude/rules/`)
- `project.md` — Mission, NexoFlow-Separation, Faceless-Constraint, Meta-Angle-Policy, Code-Quality
- `security.md` — Secret/Code-Handling, Multi-Tenant-Scoping, Anti-Hallucination, Content-Anonymization, Rate-Limiting
- `frontend.md` — Next.js 15, TypeScript strict, Tailwind, shadcn/ui, Accessibility, Performance-Budget
- `backend.md` — Route-Handlers, Inngest, Supabase-Scoping, LLM-Provider-Abstraktion, Cost-Guardrails
- `workflow.md` — Session-Discipline, Parallel-by-default, Commit-Discipline, Strategic-Checkpoints, Kill-Gate-Checks, **Sub-Agent Prompt Requirements** (6 binding clauses: no parent-leak, schema-first, Next-15 rendering-mode, report format, edit boundaries, verify-before-claim)
- `testing.md` — Unit/Integration/E2E-Strategy, Mock-Kwargs-Rule, Coverage-Targets, Rubric-Contract-Tests

## Commands (`.claude/commands/`)
- `session-end.md` — Session-Wrap mit State-Capture, Kill-Gate-Check, Auto-Commit
- `gate-check.md` — Binary-Verdict zu aktuellem Kill-Gate (G0/G-Acc/G-Pay/G1/G2/G3)
- `content-batch.md` — Manueller Content-Extraction-Trigger für pending Reviews

## Hooks (`.claude/hooks/`)
- `pre_commit_time_lock.sh` — Blockt Commits Mo-Mi 06-18 CH (NexoFlow-Protection)
- `pre_push_separation_check.sh` — Blockt Push wenn Diff `sidehustle/` berührt (D7)
- `post_tool_use_edit.sh` — Prettier-Check auf bearbeitete TS/TSX/JSON/MD Files

## Memory (`~/.claude/projects/-home-el-p-projects-rulepack/memory/`)
`project_current_status` · `kill_gates` · `plan_reference` · `user_profile` · `business_metrics` (ab Phase 1)

## Plan
Master-Plan: `~/.claude/plans/gut-wir-ind-vectorized-stallman.md` (Faceless-Autonomous Variant A)
Idea-Source: `docs/idea-evolution-opus-2026-04-23.txt` (4h Opus-Konzept-Session)
Features: `FEATURES.md` (dieses Projekt, Phase-0-W1 aufgebaut)

## Current Phase
**Phase 0 — Pre-Sell Validation (W1-W2, 25.04-08.05.2026)**
Max 30h + CHF 300 Cap.
Kill-Gate G0 am 08.05.2026: ≥3 zahlende Pre-Orders CHF 49 **OR** ≥100 Email-Signups **OR** ≥1 Short >1k Views.
Unter allen 3 → STOPP.

## Kill-Gates (binding)
| Gate | Timing | Threshold | Cap |
|------|--------|-----------|-----|
| G0 Pre-Sell | W2 08.05.2026 | ≥3 Pre-Orders OR ≥100 Signups OR ≥1 Short >1k Views | 30h + CHF 300 |
| G-Acc | W5 | Review-Engine TPR ≥70% auf 10 Test-Setups | kumul 60h + CHF 700 |
| G-Pay | W9 | 2/3 Test-Installs Success | kumul 120h + CHF 1'800 |
| G1 Launch | W12 | ≥5 Kits + ≥500 Signups + ≥30 Content-Assets + ≥1 Video >5k Views | 170h + CHF 2'800 |
| G2 PMF | W24 (Monat 6) | ≥20 paying Users + 1k YT-Shorts-Subs + ≥3 Video-Attribution-Sales | 280h + CHF 4'500 |
| G3 Revenue | W36 (Monat 9) | MRR ≥CHF 2'000 | 400h + CHF 6'500 |

## NexoFlow-Separation (HART)
- KEIN Code-Share zwischen sidehustle/ und rulepack/
- Separate Anthropic-Workspaces + API-Keys
- Separate Stripe/Lemon-Squeezy-Accounts
- Keine Vermischung Buchhaltung
- Wenn NexoFlow-Gate G4 (3 paying by 28.06.2026) MISST → Rulepack pausiert 4+ Wochen sofort
- Solange NexoFlow-Projektordner aktiv ist (Mo-Mi), wird Rulepack NICHT angefasst

## Arbeitszeit-Regeln
- **Zeit-Fenster:** Fr-So + Di/Do Abende. HART 15h/Woche Cap.
- **NexoFlow-Lock:** Mo-Mi 06-18h = kein Rulepack-Commit, kein Tooling
- **Wöchentlicher Sonntag-Check:** Spend + Stunden-Audit. Über Cap → Scope-Cut nächste Woche

## Commands (future)
```bash
npm run dev              # Next.js dev
npx rulepack-cli install <kit-slug>   # CLI installer end-user
pnpm test                # Test suite
```

## Self-Improvement
After every work session: append Learned Mistake in "Learned Mistakes" with date.

## Learned Mistakes

- [2026-04-24] AGENT-LEAK: Subagent built `/fixes/fix-content.ts` with verbatim terminology from the *parent* working directory's CLAUDE.md (`Session BETA/KAPPA`, `Phase 4 — MOAT + GTM`). That content was user-facing and would have broken D7 separation. → Every agent prompt must include "do not reference concepts, terms, or phase names from outside this project; invent generic alternatives where examples are needed."
- [2026-04-24] SCHEMA-DRIFT: Wrote dashboard queries referencing columns (`licenses.issued_at`, `kits.title`, `reviews.source`, `licenses.kind`) that don't exist in the migration — PostgREST 400s on every dashboard hit. → For any Supabase query, read the exact column list from the `.sql` migration first; never assume column names from domain intuition.
- [2026-04-24] FUTURE-DATE: `articleSchema({ datePublished: '2026-04-25' })` literal across 50 pages, where today was 2026-04-24. Google rich-results validator rejects future dates. → Per-article `datePublished` must be ≤ today; pin to a `const FIXES_PUBLISHED_AT` and bump deliberately.
- [2026-04-24] NEXT15-DUPLICATE-EXPORTS: `export const dynamic = 'force-dynamic'` + `export const revalidate = N` on the same page — Next picks force-dynamic and silently ignores revalidate. Pick one per page; drop the other with a code comment.
- [2026-04-24] HTML-ENTITY-IN-TEMPLATE: `` `${kitName} — here&apos;s your next move` `` renders "here&apos;s" literally as text because template literals pass through React's text escape. Use real apostrophes in JS strings; entity form is only for JSX text nodes.
- [2026-04-24] A11Y-LIVE-COUNTER: Wrapping an animating number in `aria-live="polite"` makes screen readers announce every intermediate value (0, 1, 2, …, 62). Keep the animation `aria-hidden` and expose the final value once via a separate `sr-only` `role="status"` sibling.
- [2026-04-24] STORAGE-PATH-DRIFT: Two callers listing the same Supabase bucket — `blog/page.tsx` passed `'blog'`, `sitemap-sources/blog.ts` passed `''`. Sitemap would list the wrong set of slugs. → Extract the prefix to a single `const` in one module if two callers touch the same bucket.
- [2026-04-24] AGENT-FABRICATED-SCHEMA: Subagent invented MCP config fields (`"timeout": 30000`, `"toolPrefix": "gh_"`) that don't exist in Claude Code. Real timeout is `MCP_TIMEOUT` env var; tool-name disambiguation needs `disabledMcpjsonServers` or fork-and-rename. → The schema-first rule (workflow.md clause 2) extends beyond Supabase to ANY config file: settings.json, .mcp.json, hooks JSON. Subagent prompts that touch config schemas must paste the documented schema inline, not let the agent guess.
- [2026-04-24] AGENT-FAKE-BUILTIN: Subagent listed `/install` as a Claude Code built-in slash command. Real built-ins are `/install-github-app` and `/install-slack-app`. Same drift in `rubric.yaml`. → Feature/built-in references in user-facing copy need verify-before-claim (workflow.md clause 6). Affected files patched: `fix-content.ts` CMD-03, `rubric.yaml` CMD-03 description.
- [2026-04-24] TEST-ASSERTION-MISLABEL: A test titled "returns empty array for a category with no hits (defensive)" actually asserted the OPPOSITE — that a populated category returns hits. Title lied about behaviour. → When writing tests for defensive branches, assert the actual defensive behaviour using a forced-fake input (e.g. `'not_a_real_category' as unknown as RubricCategory`), not a real one.
- [2026-04-24] BRITTLE-URL-ASSERT: `seo.test.ts` asserted hardcoded `https://rulepack.io/...` URLs. Module captures `SITE_URL` at import time — if vitest setup ever sets a different `NEXT_PUBLIC_SITE_URL` before import, every URL assertion would fail. → Capture `siteUrl('/')` once into a `ROOT` const at top of test file and template URLs as `${ROOT}/path`. Resilient to env changes.
- [2026-04-24] AGENT-FABRICATED-CLAUDE-CODE-API: Blog-post agent invented Claude Code hook env vars (`CLAUDE_TOOL_NAME`, `CLAUDE_TOOL_INPUT`, `CLAUDE_FILE_PATH`, `CLAUDE_STOP_REASON`, `CLAUDE_FILES_READ`, `CLAUDE_SESSION_DURATION`, `CLAUDE_COMPACT_TRIGGER`). Real schema: hooks read JSON from stdin with fields `{session_id, transcript_path, cwd, hook_event_name, tool_name, tool_input, tool_response, ...}`. Every `"${CLAUDE_*:-}"` reference in the post would have silently evaluated to empty — copy-pasted hooks wouldn't have functioned. → Same root cause as AGENT-FABRICATED-SCHEMA: agent invented plausible-looking identifiers without verifying. workflow.md clause 2 extended to make WebFetch on docs the explicit authorized fallback for any technical-content prompt.
- [2026-04-24] AGENT-FABRICATED-MCP-ENV-VAR: Same blog-post agent claimed `MCP_TOOL_TIMEOUT` env var exists alongside `MCP_TIMEOUT`. Only `MCP_TIMEOUT` is documented. The fix in the post is "set MCP_TIMEOUT for startup; per-tool timeouts must be enforced server-side because no CLI knob exists." → Pattern is now established: agents will fabricate Claude-Code / MCP / Anthropic-API identifiers when not given the docs. The post-mortem caught it via R8 reviewer's WebFetch on the docs — the agent's own verify-before-claim only checked parent-leak terms, not API existence.
- [2026-04-24] SELF-INTRODUCED-FABRICATION: While fixing the MCP-02 fix-content entry (one session earlier, in response to R7 feedback that the `"timeout"` JSON field doesn't exist), the main thread itself added `MCP_TOOL_TIMEOUT` env var as the "right" fix without verifying it exists. R8's docs-WebFetch this session caught that one fabrication had been swapped for another. → The schema-first rule applies to the main thread too, not only to delegated agents. When patching a previously-fabricated identifier, verify the replacement against docs BEFORE writing the patch. Especially dangerous for "obvious" patterns ("if MCP_TIMEOUT exists, MCP_TOOL_TIMEOUT must too" — wrong).
- [2026-04-24] REVIEWER-FABRICATION: Session-N+1 R-N+1 reviewer flagged mcp-doctor as not addressing MCP-02 deeply enough, and SUGGESTED adding a `jq '.value.timeout'` check against `.mcp.json` — referencing the established fabricated `"timeout"` JSON field. Reviewer slipped on the same pattern its prior cousin (R7) created. → Even reviewers can fabricate. When applying a reviewer's suggestion, sanity-check it against the captured Learned Mistakes (especially anything tagged AGENT-FABRICATED-*). The verification gates in `docs/plans/multi-session-execution.md` catch fabrications in CODE; they don't catch fabrications in REVIEWER REPORTS — a human/main-thread read is required before applying.
