# Rulepack Dev Guide

For the maintainer. For external contributors later — see CONTRIBUTING.md (W8+).

## Prerequisites

- Node.js 20+
- pnpm 9+ (`npm install -g pnpm@9`)
- Supabase CLI (`npm install -g supabase`)
- Inngest CLI (`npm install -g inngest-cli@latest`)
- Docker Desktop or equivalent (for `supabase start`)

## First-time setup

```bash
git clone https://github.com/rulepackhq/rulepack
cd rulepack

# Install all workspaces
pnpm install

# Copy env template
cp .env.example .env.local
# Fill in values per docs/ACTIONS.md

# Start local Supabase (Postgres + Auth + Storage)
supabase start

# Apply schema
supabase migration up

# Seed launch kits + stub solutions
supabase db seed --file supabase/seed.sql

# (Optional, for end-to-end test) Start Inngest dev server
inngest-cli dev

# Start Next.js
pnpm dev
```

Landing: http://localhost:3001
Supabase Studio: http://localhost:54323
Inngest dashboard: http://localhost:8288

## Daily development

```bash
pnpm dev                     # Next.js
pnpm -r typecheck            # all workspaces
pnpm -r test                 # unit + integration
pnpm test:watch              # (in a single workspace)
pnpm format                  # write
pnpm format:check            # verify
```

## Testing the review pipeline end-to-end (local)

```bash
# 1. Make sure supabase + inngest dev are running
# 2. Set brand id in .env.local (from `select id from brands where slug = 'rulepack';`)
# 3. curl:

curl -X POST http://localhost:3001/api/review \
  -H 'Content-Type: application/json' \
  -d '{
    "source_type": "github",
    "repo": "anthropics/anthropic-quickstarts"
  }'

# Expected: 202 with review_id + share_token.
# Inngest dashboard (localhost:8288) shows review.run executing.
# Poll: curl http://localhost:3001/api/review/<review_id>/status
# When status=completed: open http://localhost:3001/r/<share_token>
```

## Cost guardrail

Before running `runReview()` against real Anthropic API:
1. Ensure `ANTHROPIC_API_KEY` is the Rulepack workspace key (NOT NexoFlow)
2. Set `ANTHROPIC_DAILY_CAP_USD=5` in `.env.local` for dev (cheap; production is 100)
3. Check `/api/health` returns 200 before any real calls

## Adding a new rubric check

1. Edit `packages/config/rubric.yaml`
2. Run `pnpm -r test --filter @rulepack/content-pipeline` — the rubric-loader test validates schema
3. Add a fixture setup that triggers it in `tests/fixtures/rubric/setups/`
4. Update the fixture's `expected.json` with the new `check_id`
5. Commit with `feat: add SEC-11 check for <thing>`

## Running against a real API key (manual)

```bash
# From a sub-shell with the key exported:
ANTHROPIC_API_KEY=sk-ant-... \
RUN_LLM_TESTS=1 \
pnpm --filter @rulepack/content-pipeline test
```

Never commit a real key. Never set it in the default .env.local if you share your machine.

## NexoFlow separation checks

Before every push:
```bash
git diff HEAD --name-only | grep -E "sidehustle/|NexoFlow|nexoflow"
# should print nothing
```

The pre-push hook enforces this automatically. CI also enforces it via `.github/workflows/separation-check.yml`.

## Time-lock enforcement

Commits Mon-Wed 06-18 CH are blocked by `.claude/hooks/pre_commit_time_lock.sh`. To bypass for genuine emergencies:
```bash
git commit --no-verify -m "chore: emergency fix"
```
Bypass counts against Rulepack-time budget — log it in the weekly audit.

## Deploy (Phase 0)

1. Push to `main`
2. Vercel auto-deploys (configured via `vercel.json`)
3. Set env vars in Vercel dashboard (use Production for prod-only keys)
4. Watch Sentry for errors in first 10 min

## Deploy (Phase 1+, with Inngest)

1. Register Inngest production app via `inngest-cli login && inngest-cli deploy`
2. Ensure `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY` in Vercel env
3. Verify `/api/inngest` returns 200 in prod
4. Trigger a smoke review to confirm end-to-end

## Kill-gate check

```bash
# Check current kill-gate status. Scripted version ships W8.
pnpm gate-check   # <- placeholder, not implemented yet
```

For now: open the Rulepack vault daily note and the Plausible dashboard.

## Useful queries

```sql
-- How many reviews this week?
select count(*) from reviews where created_at > now() - interval '7 days';

-- Average score
select round(avg(score)) from reviews where status = 'completed';

-- Paying customers by kit
select k.slug, count(*) from licenses l
  join kits k on k.id = l.kit_id
  where l.is_active = true
  group by k.slug;

-- Waitlist growth
select date_trunc('day', created_at) as day, count(*)
  from waitlist_signups
  group by 1
  order by 1 desc
  limit 14;
```
