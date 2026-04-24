# Rulepack — Backend Rules (Next.js Route Handlers / Inngest / Supabase)

## Runtime Choice
- Route handlers default `runtime = 'nodejs'` (Anthropic SDK needs Node).
- Use `runtime = 'edge'` only for thin proxies and `/api/health`.
- Inngest functions run on Vercel Functions (Node) with explicit `export const maxDuration`.

## API Design
- Every endpoint under `/api/*`.
- Request validation with Zod schemas at the entrypoint.
- Response validation with Zod on the way out (paranoid mode on for public endpoints).
- Error responses: `{ error: string, details?: object }` with proper status codes.
- 400 for validation, 401 unauth, 403 forbidden, 404 not found, 409 conflict, 429 rate-limited, 500 internal.

## Database Access
- Supabase client factories in `src/lib/supabase/`:
  - `createServerClient()` — route handlers (with auth)
  - `createServiceClient()` — server workers (service role, bypasses RLS)
  - `createBrowserClient()` — client components (auth)
- EVERY query goes through `db.scoped(brandId)` helper. No raw `.eq('brand_id', ...)` calls — the helper enforces it.
- Parameterized queries always. Never interpolate user input into filter predicates.

## Multi-Tenant Scoping
```typescript
// packages/db/src/scoped.ts
const supabase = createServiceClient();
const db = scoped(supabase, brandId);
const { data, error } = await db.from('reviews').select().eq('id', reviewId);
// ↑ helper auto-adds `.eq('brand_id', brandId)` + runtime assertion
```

## Inngest Functions
- One function per file under `src/inngest/functions/*.ts`.
- Every function:
  - Has an explicit `id` (slug, stable across deploys)
  - Uses step functions for retryable units
  - Sets `concurrency` appropriately (rate-limited ones cap at 1)
  - Returns a structured result
- Idempotency via `event.id` or explicit idempotency key (e.g. `review_id`).

## LLM Provider Layer
- `packages/content-pipeline/src/llm/` exposes `LLMProvider` interface.
- Claude impl (`claude.ts`) uses Anthropic SDK with prompt caching (`cache_control: ephemeral`).
- OpenAI impl (`openai.ts`) as fallback.
- Never import `@anthropic-ai/sdk` outside this folder.
- Model tier routing via `selectModel(taskKind)`:
  - `inventory` → Haiku 4.5
  - `rubric_check` → Sonnet 4.6 (cached rubric)
  - `ranking` → Opus 4.7
  - `anonymization` → Haiku 4.5
  - `content_script` → Sonnet 4.6

## Cost Guardrails
- Every LLM call goes through `trackedCompletion(provider, task, opts)` wrapper.
- Wrapper checks daily cap (`ANTHROPIC_DAILY_CAP_USD`) before making call.
- Wrapper logs `{input_tokens, output_tokens, cost_usd, cache_hit_rate}` to `review_artifacts`.
- Monthly cap triggers alert (Sentry) but does not block (prevents silent data loss).

## Error Handling
- External calls: `try/catch` + retry with exponential backoff (max 3x).
- Structured errors: custom classes `ReviewError`, `PipelineError`, `PublishError`.
- Never throw raw `Error` — always use the structured error class with `code` and `retryable` flag.

## Testing
- Mock Anthropic/OpenAI in unit tests via MSW.
- Real Supabase via `supabase start` for integration tests (local).
- No real API calls in CI — all mocked.
