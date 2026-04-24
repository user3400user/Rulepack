# Session Archive · 2026-04-24 · Platform polish + review

Third Rulepack session, same day as the W0-extended-build push. The user approved
shipping all Tier-1 polish features in one pass (#1-12 from the plan) and then
running a `/review` over the whole delta before closing.

## Scale

- Files: ~210 (up from 276 end of prior session — many rewrites, some additions)
- Packages: 6 (no change in count; `@rulepack/config` tests added)
- Repo: still NOT git-initialized (user's Block E)

## What shipped (Tier-1, all 12)

### Main thread (me — 7 features + foundation)
- **Wave 0 foundation** — BACKLOG.md (parked items with triggers), `@/lib/seo.ts` (pageMetadata + 7 JSON-LD schema builders), expanded `sitemap.ts` with dynamic sources (blog / fixes / solutions), `@/lib/fixes-data.ts` (slug-addressable rubric helper), package.json deps (next-mdx-remote / shiki / framer-motion / reading-time / rehype-* / remark-gfm), root `layout.tsx` metadata hardening + JSON-LD in head
- **Feature 4** — OG card variants: 3 templates (score / finding / category) + story format + deterministic stableHash pick; generic `/api/og` for blog/fixes; 7-day cache matching retention
- **Feature 8** — Quiz → archetype pipeline: 6 archetypes, framer-motion transitions, A/B/C/D/E keyboard nav, shareable archetype text, JSON-LD FAQ schema on the quiz page
- **Feature 9** — Pro page overhaul: Free/Pro compare card, early-access seat counter, 7-question FAQ with schema, Product schema with CHF 29 pricing
- **Feature 10** — Email polish: `_layout.tsx` shared shell + `_components.tsx` primitives; all 5 transactional emails rebuilt (order-confirm / waitlist-welcome / install-checkin / review-unlock / pro-trial-reminder)
- **Feature 11** — Dashboard "next action" pattern: 6-state decision tree, score trend sparkline SVG, activity feed, recommended-kits widget
- **Feature 12** — Kit consumption UX: contextual WhatsNextCard per slug, CopyInstallBlock, KitStatusBadge, KitMetaRow
- Also: error.tsx + not-found.tsx polish, review page (with FAQ + how-it-works), welcome page (per-kit next-steps), about page (faceless-brand explanation), CLI doctor + list + error-hint rewrite

### Agent thread (5 parallel frontend-architect agents)
- **Feature 1** — MDX blog pipeline: `lib/mdx.ts` (next-mdx-remote/rsc + shiki + reading-time + headings), post-card / tag-filter / TOC / copy-code-button / related-posts, 3 seed MDX posts
- **Feature 2** — Landing overhaul: 8 composable sections (site-header / hero / how-it-works / categories-grid / value-props / kits-teaser / testimonials / faq / secondary-cta), MotionSection wrapper with reduced-motion, reads rubric for live category counts
- **Feature 3** — Result page wow-pass: animated score ring + spring counter, diff-style top-3 findings with before/after, locked-tease with email capture + Pro CTA, kit-recommendation (severity-weighted ranking), share-row (X/LinkedIn/HN/Reddit/Bluesky), sticky-header, polling-state, empty-findings
- **Feature 5** — Programmatic /fixes tree: 50 detail pages + 8 category pages + index = 59 routes, `fix-content.ts` with bespoke impact paragraphs + before/after code for ~28 of 50 checks, Article + HowTo + SoftwareSourceCode schema per page
- **Feature 7** — Solutions library UI: catalog with filter/sort, recommendations scored against user's review findings, install-command copy, file preview, toast provider

## Review pass (R1-R5, 4 specialized audits)

- **R1 quality-engineer** — type + bug hunt
- **R2 frontend-architect** — a11y + client/server + responsive
- **R3 technical-writer** — brand voice + copy
- **R4 performance-engineer** — rendering strategy + perf
- **R5 quality-engineer** — /fixes tree (launched after Feature 5 finished)

### CRITICAL fixes applied
- **D7 separation violation**: `fix-content.ts` contained `Session BETA/KAPPA`, `Phase 4 — MOAT + GTM`, `W6 Design-Partner LIVE` — verbatim NexoFlow terminology leaking into public Rulepack copy (agent pulled from parent CLAUDE.md). Purged.
- **Dashboard schema mismatches**: queries referenced `reviews.source`, `licenses.issued_at/kind/expires_at`, `kits.title/duration_minutes`, `orders.amount_chf` (wrong handling) — none existed. Realigned to actual migration. Pro status moved to `users.pro_tier_active + pro_tier_expires_at`.
- **Kit-recommendation pricing drift**: CHF 39 / CHF 49 (wrong) vs CHF 49 / CHF 89 (every other surface). Fixed.
- **Future datePublished**: 50 articles had `'2026-04-25'` — Google rich-results rejects future dates. Pinned to `FIXES_PUBLISHED_AT` const.
- **`/og/default.png` missing**: DEFAULT_OG fallback in `lib/seo.ts` rerouted to generic `/api/og?title=...` render so all social previews work.
- **HTML entity in JS template**: `${kitName} — here&apos;s your next move` rendered the entity literally. Fixed.

### HIGH a11y fixes applied
- Dashboard had no mobile nav — built client component `dashboard-nav.tsx` with drawer + aria-current + keyboard focus
- Landing had no mobile menu — added disclosure button + Escape-to-close
- Score-hero counter was inside `aria-live="polite"` → SR spam. Moved announcement to sr-only static once; counter aria-hidden
- Score-hero H1 missing score value — added sr-only span "Score N of 100"
- Blog post-card nested h2-in-link with aria-label that erased context — restructured
- Blog tag-filter used `display: contents` role=listitem (Safari drops) — converted to real ul/li
- Landing hero animate-ping without reduce-motion guard — added `motion-reduce:animate-none`
- Dashboard reviews in-progress rows were `<a href="#">` dead — conditional span
- Sticky-header `role="banner"` wrong — changed to `role="region"`
- Severity chips were color-only — added glyph (●/▲/◆/·/○)

### HIGH perf fixes applied
- 3 pages had `force-dynamic` + `revalidate` set together (contradictory) — cleaned up, one per page with rationale
- OG endpoint was `force-dynamic` defeating CDN — switched to `revalidate=3600` with `max-age=604800` (matches 7-day retention)
- Blog sitemap listed files from bucket root but reader lists from `blog/` subfolder — aligned
- Sitemap had no `revalidate` — set to hourly

### Copy/voice normalization
- "Run free review" normalized across not-found / pro / blog post / library / recommended-kits (was 5 variants)
- First-person "Open my review" / "Re-read my review" → third-person
- "unlimited scans" clarified (kits ≠ unlimited forever; 30-day Pro included)
- "Top 3 gets you 80% of the way" fabricated stat → honest
- "Running free reviews" plural share copy → "Get your free review"
- "Ships W8 / W11" internal roadmap lingo → "Available post-launch" / "July 2026"
- CHF 29/month → CHF 29/mo consistency

## Deferred (BACKLOG.md with concrete triggers)

- 22 of 50 fix pages lack before/after diffs (RUL/CMD/some MCP/AP) → content-depth pass
- Blog index + related-posts memoization (scale-gated: >20 posts)
- Dashboard popularity query view (scale-gated: P50 >500ms)
- Landing client-section split (scale-gated: LCP miss)
- `<img>` → Next Image (needs `next.config.mjs` remotePatterns)
- LazyMotion bundle reduction
- Duplicate auth query dedupe with React.cache

## Meta-learnings

- **Agent parallelization with strict file-scope separation actually works.** 5 frontend agents each owning a disjoint subtree produced 5 compatible trees without merge conflicts. Concept note `Agent-Parallelization-File-Scope.md` captures the pattern.
- **Agents leak parent-project terminology.** The /fixes agent pulled verbatim from the parent (sidehustle) CLAUDE.md — "Session BETA/KAPPA", "Phase 4 — MOAT + GTM" ended up in public Rulepack copy. **Fix for next session:** add "do not reference concepts, phase names, session letters, or milestone names from outside this project; invent generic alternatives" as a standing clause in every subagent prompt.
- **Agents assume schema column names without checking.** Dashboard/kits/sitemap queries referenced columns that don't exist. Next time: in the agent prompt, paste the exact column list from the migration rather than a prose data-model description.
- **Next 15 `dynamic` + `revalidate` contradiction is silent.** Several agents set both. The framework picks `force-dynamic` and silently ignores `revalidate`. Teach this upstream.
- **Reviews worth doing.** The review pass caught the pricing drift, the schema mismatches, and the D7 leak — none of which surfaced during the build. Multi-dimensional audit (types / a11y / voice / perf) is now part of the feature-ship workflow.

## No commit

Repo not git-initialized — the user's Block E in MANUAL-TODO. First commit will happen after they run `git init` + create the GitHub org + push. This archive is the canonical record until then.

## Next session

1. Apply the agent-prompt "no parent-project leak" clause to any future subagent delegations (both in rules + in ad-hoc prompts).
2. Content-depth pass on the 22 thin /fixes pages (add before/after diffs from real rubric knowledge).
3. Write tests for the new libs: `lib/fixes-data.ts`, `lib/mdx.ts`, `lib/seo.ts`, `lib/quiz-tree.ts` archetype derivation.
4. MDX seed expansion — more high-signal blog posts for SEO ranking pressure.
5. Either git-init the repo myself (with user approval) or wait for user's Block E.
