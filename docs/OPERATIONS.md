# Operations Runbook

What to do when things go wrong. Phase 1 keeps it simple — a single founder operating a
production system, so the runbook favors fast-recovery over perfect-observability.

## Table of contents

1. [First 15 minutes of any incident](#first-15-minutes)
2. [Pipeline degraded](#pipeline-degraded)
3. [Cost spike](#cost-spike)
4. [Anthropic outage](#anthropic-outage)
5. [Supabase incident](#supabase-incident)
6. [Vercel deploy broken](#vercel-deploy-broken)
7. [Leaked content — pull it down](#leaked-content)
8. [Refund storm](#refund-storm)
9. [DSGVO request](#dsgvo-request)
10. [Weekly routine](#weekly-routine)

## First 15 minutes

1. Check `/api/health` — 200?
2. Check `/api/health/deep` with `x-health-secret: $HEALTH_CHECK_SECRET` — every dep ok?
3. Check Sentry — new error spike?
4. Check Plausible — traffic falling off a cliff?
5. Check Inngest dashboard — function failures?

If 1-2 green but 3-5 red: user-facing, fix asap. If 1-2 red: system-wide, follow below.

## Pipeline degraded

Symptoms: `content_assets` with status=failed rising; Inngest showing repeat failures.

1. Flip feature flag: set Vercel env `CONTENT_PIPELINE_HEALTH=degraded`, redeploy.
   This halts `content.extract` — review engine still works.
2. Inspect failures: `select failed_reason, count(*) from content_assets where status = 'failed' and created_at > now() - interval '1h' group by failed_reason order by 2 desc;`
3. Common causes:
   - Anthropic rate limit → backoff + retry later
   - Remotion Lambda timeout → video-only, turn off video-generator flag
   - Submagic API 500 → swap to manual captions or skip Submagic stage
4. Re-enable in reverse: degraded off → then flag specific generators.

## Cost spike

Symptoms: daily Anthropic spend approaching $100 cap.

1. Check `review_artifacts` for the last hour — which `task` burned tokens?
2. If `rubric_check` dominates: rubric may have grown too big. Cache-check should hit ~90%.
3. If `ranking`: Opus output went wild. Lower `max_tokens` in `pipeline.ts`.
4. If `content_*`: content-pipeline spiking. Reduce `max_generations_per_hour_per_brand` in
   `thresholds.yaml`.
5. Hard-stop: set `ANTHROPIC_DAILY_CAP_USD=0` in Vercel → every review returns 503 until cap
   is raised again.

## Anthropic outage

Symptoms: all reviews failing with 5xx.

1. TrackedLLM auto-fails-over to OpenAI if `OPENAI_API_KEY` is set and the Claude error is
   retry-able (5xx, overloaded, timeout).
2. If OpenAI also down: `CONTENT_PIPELINE_HEALTH=degraded`, pause review-run (set Vercel env
   `REVIEW_ENGINE_OFFLINE=1` — /api/review returns 503 friendly message).
3. Communicate: `/launch` page gets a banner, status-tweet from brand account.

## Supabase incident

Symptoms: database errors, storage 5xx.

1. Check Supabase status page: https://status.supabase.com
2. If reads are degraded but writes ok: cache-warmer pages will keep working. Landing stays up.
3. If writes fail: accept the read-only mode, don't retry-flood.
4. DR: Supabase has point-in-time recovery at Pro tier (enable before 1k paying users).

## Vercel deploy broken

Symptoms: 500 on every route after a push.

1. **Rollback** via Vercel dashboard (one click to previous deployment).
2. Do NOT push a "fix" without reproducing locally first.
3. If the rollback also fails: Next.js might have cached-build corruption. Force
   `VERCEL_FORCE_NO_BUILD_CACHE=1` and redeploy.

## Leaked content

Symptoms: a user reports that content based on their review reveals their repo/company.

1. Immediate: find the asset(s) — `select id, storage_path, payload from content_assets
   where seed_id in (select id from content_seeds where review_id = '<id>');`
2. Delete publishing jobs: `update publishing_jobs set status = 'cancelled' where asset_id
   in (<...>);` — this prevents re-publish.
3. Delete the asset from platform (blog: remove MDX; X: delete tweet; LinkedIn: delete post).
4. Delete from Rulepack: `delete from content_assets where id = ...;`
5. Apologize to user by email. Refund if they had a paid interaction.
6. Post-mortem: why did anonymization miss it? Update `regex-gate.ts` patterns or rubric.

## Refund storm

Symptoms: >5% of kit-buyers requesting refund within 24h.

1. Check CLI install-success telemetry: if install success-rate dropped, the kit shipped
   broken. Pull kit from `/kits/[slug]` (set `is_active=false` on `kits` row).
2. Issue refunds via Lemon Squeezy dashboard — batch action.
3. Email every affected customer: "We shipped a bad version. Refunded. Here's what we
   changed. Try again when v+1 ships?"
4. Post-mortem in `docs/incidents/<date>-<title>.md`.

## DSGVO request

Someone asks for their data to be deleted.

1. Find all their rows:
   - `select * from waitlist_signups where email = ?`
   - `select * from users where email = ?`
   - `select * from reviews where user_id = ? or email = ?`
   - `select * from orders where email = ?`
   - `select * from licenses where user_id = ?`
2. Delete in order: licenses → orders → reviews (cascades) → users → waitlist.
3. Purge Storage objects tied to their uploads (search by user_id's reviews).
4. Confirm to requester by email within 24h.

## Weekly routine

Every Sunday, 20-30 min:

- [ ] `just check` — CI should be green already, but re-verify
- [ ] Check cost: Anthropic + Lemon Squeezy + Resend + ElevenLabs + Submagic — sum vs. budget
- [ ] Check hours: total hours logged this week in journal — vs. 15h cap
- [ ] Admin → Pipeline page: approval rate >50% means your confidence-score needs tuning
- [ ] Admin → Metrics snapshot: distance to next kill-gate
- [ ] Inbox (`~/vault/00-Inbox/`): process every note
- [ ] Newsletter: approve/reject candidate solutions, write and send
