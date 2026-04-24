# Backlog — Parked, Not Forgotten

Items deliberately deprioritized this session so we can ship the platform-polish push.
Everything here has a reason why, and a trigger for when it comes back.

## Security & trust hardening (parked, explicit user framing)

- [ ] Session-rotation + revoke-all-sessions UI · trigger: first paying customer
- [ ] Audit log UI (self-serve retrieval by date-range) · trigger: first enterprise lead
- [ ] Anti-abuse: IP-based anomaly detection on /review · trigger: first scraping incident
- [ ] Hard rate-limit on /api/og route (expensive) · trigger: Plausible shows >100 req/min per IP
- [ ] Content-security-policy headers full sweep · trigger: G1 launch week-before
- [ ] Bot-detection via Cloudflare Turnstile on waitlist · trigger: >5% spam signups
- [ ] DSGVO subject-access-request flow UI · trigger: first SAR email
- [ ] 2FA for admin approval UI · trigger: first admin compromise scare

## Testing-agent sweeps (parked, come after "perfect platform")

- [ ] Comprehensive test suite for content-pipeline (snapshot tests for all 5 generators) · trigger: post-Tier-1
- [ ] Regression harness for rubric (each check gets paired positive + negative fixture) · trigger: W5 G-Acc gate
- [ ] End-to-end Playwright suite (landing → review → result → signup → purchase) · trigger: W11 launch-readiness
- [ ] Load/chaos tests for Inngest workers · trigger: post-G1 MRR ≥CHF 500
- [ ] Accessibility audit with axe-core · trigger: post-Tier-1
- [ ] Visual regression via Chromatic or Percy · trigger: after design-language stabilizes

## Admin / operations polish

- [ ] Approval queue: batch-operate, preview quality, reason tags · trigger: queue hits 10+ items
- [ ] Newsletter: real issue builder, Resend Broadcasts integration, A/B subjects · trigger: W4 first issue
- [ ] Pipeline health dashboard: worker latency, failure rate trend, cost breakdown · trigger: G1 launch week
- [ ] Review engine cost per run tracking UI · trigger: monthly spend >$150
- [ ] Content-assets "rejected" re-queue flow · trigger: approval-rejection rate >30%

## Observability expansion

- [ ] Sentry breadcrumbs for user-facing actions (review-submit, kit-install, share) · trigger: post-Tier-1
- [ ] Structured log export to external sink (Axiom/Logflare) · trigger: W11 launch
- [ ] Conversion funnel dashboard in Plausible (custom events aligned to Tier 1 flows) · partially done in Feature 11
- [ ] PostHog integration for session replay + heatmaps · trigger: first 100 unique users
- [ ] Error-budget SLI/SLO tracking · trigger: post-PMF

## Review engine accuracy (W5 G-Acc — big separate session)

- [ ] 10+ curated test-setup fixtures in `tests/fixtures/rubric/setups/` · trigger: W4 (a week before G-Acc)
- [ ] TPR / FPR measurement harness: `pnpm rubric-accuracy` · trigger: W5
- [ ] Rubric v0.2: promoted promoted checks to "high-signal only" after real-world run · trigger: W5 after first real reviews
- [ ] Confidence calibration per check (bring uncertain checks to 0.85+ TPR) · trigger: G-Acc <70%
- [ ] Multi-shot prompting for ambiguous findings · trigger: false-positive rate >20%

## Content pipeline — later phases

- [ ] Video pipeline (Remotion + ElevenLabs + Submagic) · trigger: W7 (Phase 1b explicit)
- [ ] TikTok publisher once API access approved · trigger: W9 earliest (API review 2-4w)
- [ ] Instagram publisher (Graph API) · trigger: Phase 1b W10
- [ ] Newsletter Broadcasts sending · trigger: first 50 subscribers
- [ ] Programmatic SEO pages for solutions (`/solutions/[slug]` rich detail) · trigger: post-Feature-5
- [ ] Solutions library seeding: 15 → 40 entries · trigger: content-work, separate session
- [ ] Reddit publisher (draft-only, never auto-post) · already done as draft-only; full community engagement loop · trigger: Month 3

## CLI + kit tooling

- [ ] CLI: `rulepack doctor` offline full check · partially done, needs polish · trigger: W7
- [ ] CLI: `rulepack update` self-update mechanism · trigger: W7 npm publish
- [ ] CLI: telemetry opt-out clearer · trigger: first privacy complaint
- [ ] Kit signing + verification (tarball signature check) · trigger: security phase
- [ ] Kit registry: multi-version support per kit · trigger: first kit v2 release

## Phase 2 (locked, post-G2 only)

- [ ] DACH lokalization (DE content path) · trigger: G2 PASS + traction signal in DACH
- [ ] VS Code extension · trigger: Phase 2 explicit
- [ ] B2B API tier with SLA · trigger: first enterprise inbound (≥3 per memory)
- [ ] Team licenses (3/5/10 seats) · trigger: Pro subscribers ≥50
- [ ] Marketplace vendors (Stripe Connect, KYC) · trigger: Phase 2 explicit
- [ ] i18n framework (beyond DACH — JP, FR) · trigger: post-DACH traction

## Content depth deferrals from 2026-04-24 R5 review

The /fixes programmatic SEO tree ships 59 routes, but content density is uneven. R5 flagged:

- [x] ~~**22 of 50 fix pages lack before/after code blocks**~~ — DONE 2026-04-24 next-session via content-depth pass: 23 checks enriched (18 explicit + 5 adjacent gaps), all 50 /fixes pages now have before/after diffs. workflow.md "no parent-leak" clause held — verified via grep. Follow-up: add `references` to AP-* checks (cross-link external docs).
- [ ] **AP-* checks have no external `references`** — security/hooks checks link to Anthropic docs / Wooledge Bash Pitfalls. Anti-pattern checks should follow. Trigger: rubric v0.2 pass.
- [ ] **`<pre>` without shiki in /fixes** — intentional (bundle size), but colored before/after would lift dwell-time. Revisit when pipeline ships a tiny SSR-only highlighter (server-only shiki subset is ~40kb zipped).

## Performance deferrals from 2026-04-24 review pass

Items flagged HIGH by the perf reviewer that were **intentionally deferred** because the ROI math at current scale doesn't justify the refactor. Re-evaluate each when the trigger condition fires.

- [ ] **Blog index + related-posts shared memoization** — `app/blog/page.tsx` and `app/blog/[slug]/page.tsx` both list + download every MDX per ISR revalidation. At current post count (<5) this is <200ms and fine. Trigger: post count >20 OR Supabase storage bill spike.
- [ ] **Dashboard popularity query** — `app/dashboard/library/page.tsx` currently pulls ~5000 audit_log rows per dashboard hit to score popularity. Fix: Postgres view `v_solution_popularity` refreshed hourly. Trigger: dashboard P50 latency >500ms.
- [ ] **Duplicate license queries** — dashboard/layout.tsx and child pages each call `supabase.auth.getUser()` independently. Fix: wrap auth in `React.cache`. Trigger: dashboard P50 latency >500ms.
- [ ] **Landing client-section split** — 5 landing sections are `'use client'` only to host framer-motion reveal. Fix: push `MotionSection` to the leaf, SSR everything else. Saves ~15-20KB gz. Trigger: LCP budget miss.
- [ ] **Blog post-card raw `<img>` → Next Image** — needs `next.config.mjs` remotePatterns for Supabase Storage URL, then swap to `<Image fill sizes=...>`. Saves 100-400KB per blog-index hit once covers are set. Trigger: blog page LCP >2.5s.
- [ ] **MDX compile cache** — `lib/mdx.ts::compilePost` re-runs shiki on every page render. `generateStaticParams` already pre-builds all slugs, so this only affects new/changed posts. Acceptable.
- [ ] **LazyMotion bundle reduction** — `import { m, LazyMotion, domAnimation }` from framer-motion cuts 15-20KB gz. Trigger: overall bundle budget miss on mobile.

## Why these are parked

These items are important but the ROI math in W1-W4 window says: SEO foundation + conversion UI + programmatic content + kit-consumption-UX have higher leverage for G0 (pre-orders) and G1 (launch) than any item in this file. Once G0 passes, the relevant trigger conditions will pull items back in.

**Unlocking rule:** we do NOT pull items from this list into an active session unless one of:
1. Their trigger condition fires (e.g., scraping incident → anti-abuse)
2. A kill-gate miss-analysis shows they are root-cause (e.g., G-Acc miss → rubric fixtures)
3. User explicitly requests the item by name

Everything else waits.
