---
name: content-batch
description: Queue the next batch of content assets from recent completed reviews (W7+)
---

# /content-batch

Manually trigger a content generation batch when the pipeline has completed reviews pending content extraction. Used for catch-up after Inngest outages or when the auto-fan-out was disabled.

## Steps

1. **Consent-check** — query Supabase for reviews where:
   - `status = 'completed'`
   - `consent_content_use = true`
   - No `content_seeds` row exists yet
   - `completed_at` in the last 72h
2. **Bound the batch** — cap at 10 reviews per invocation to control cost.
3. **Fire Inngest events** — one `content.extract` event per eligible review.
4. **Report** — list review IDs queued, estimated generator cost (~$0.40/review for text+image, ~$1.50/review if video enabled).
5. **Feature-flag check** — if `CONTENT_PIPELINE_HEALTH=degraded`, abort with warning.
6. **Meta-ratio check** — if `CONTENT_META_ENABLED=false` (D10 flip has triggered), filter out any seed tagged `meta`.

## Output
- Number of events fired
- Estimated cost
- Link to Inngest dashboard for monitoring
- Any reviews skipped and why
