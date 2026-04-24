# Rulepack — Testing Conventions

## Test Strategy
- **Unit tests** for pure functions, helpers, LLM provider mocks, validators.
- **Integration tests** for Inngest functions with mocked LLM + real local Supabase.
- **Contract tests** for review rubric against a frozen set of 10 test setups.
- **E2E tests** (Playwright) for the critical user-journeys post-W8.

## Tools
- Vitest for unit + integration.
- MSW for mocking Anthropic/OpenAI/LemonSqueezy/Resend endpoints.
- Playwright for E2E (added W8).
- `@testing-library/react` for component tests.

## Mock Strategy
- Anthropic: MSW handler returns fixture JSON (stored in `tests/fixtures/claude/`).
- OpenAI: MSW handler.
- Lemon Squeezy: MSW handler with signed-payload fixtures.
- Resend: MSW + assertion-capture (verify sent emails).
- Supabase: real local (via `supabase start`), NEVER mocked for integration.
- Inngest: `inngest/test` helpers for function-level testing.

## Mock-Kwargs Rule (carried over from NexoFlow learned mistakes)
Test mocks MUST accept all kwargs the real function accepts. When a real function gains a new param (e.g. `brandId`, `userId`), mocks without the param fail silently. Add a TypeScript-level assertion in the mock factory that it conforms to the same signature.

## Coverage Targets
- `packages/content-pipeline/src/pipeline/**`: >80%
- `packages/content-pipeline/src/generators/**`: Snapshot tests against frozen seeds (all 6 generators)
- `packages/content-pipeline/src/llm/**`: >80% (includes provider selection logic)
- `apps/web/src/app/api/**`: >75% (entry points, validation)
- `packages/cli/src/**`: >85% (install logic is critical)

## Test File Layout
- `src/foo.ts` → `src/foo.test.ts` (colocated)
- Integration tests: `tests/integration/<feature>.test.ts`
- E2E: `tests/e2e/<journey>.spec.ts`
- Fixtures: `tests/fixtures/<kind>/`

## What Must NOT Be Tested Against Real APIs in CI
- Anthropic API (cost + rate-limits)
- OpenAI API
- Lemon Squeezy (would pollute production data)
- Resend (would send real emails)
- TikTok/YT/LinkedIn/X publishing APIs

## What IS Tested Against Real Local Services
- Supabase (`supabase start` spins up Postgres/Auth/Storage)
- Inngest (local dev server via `npx inngest-cli@latest dev`)

## Rubric Contract Tests
- 10 test setups in `tests/fixtures/rubric/setups/`:
  - 3 sanitized real setups (synthetic, not NexoFlow-derived)
  - 3 public open-source Claude Code setups (cached as tarballs)
  - 4 "broken" synthetic fixtures with known issues (one per severity × category)
- For each setup: expected findings in `tests/fixtures/rubric/expected/<id>.json`
- True-positive rate must be ≥70% at W5 (G-Acc gate).

## CI
- `.github/workflows/ci.yml`: runs `pnpm lint && pnpm typecheck && pnpm test` on every PR.
- Vercel preview deploy on every PR.
- Main branch auto-deploy to production.

## Forbidden in Tests
- Real external API calls (exceptions listed above).
- Sleep/wait for timing — use fake timers.
- Hardcoded UUIDs — use factories or fixtures.
- `console.log` — use Vitest `vi.fn()` assertions.
- Cross-test pollution — each test must set up/tear down its own state.
