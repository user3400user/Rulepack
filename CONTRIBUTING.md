# Contributing to Rulepack

Not currently open to outside contributors. This file exists for future collaborators
(a hire at Phase 2, or open-sourced packages).

## Internal workflow

1. Create a branch off `main`: `feat/your-change`
2. Follow the rules in `.claude/rules/` — they&apos;re project-wide and enforced.
3. Before committing, run `just check` (typecheck + lint + format + tests).
4. Commit with Conventional Commits (`feat:`, `fix:`, `refactor:`, etc).
5. NexoFlow separation is enforced mechanically — never reference anything under
   `/home/el-p/projects/sidehustle/` from this repo.
6. Open a PR; CI runs `quality` + `separation-check` + `build`.

## Rules authoring

If you change a rule under `.claude/rules/`, the hook reminds you to keep `CLAUDE.md`
in sync. CLAUDE.md is the canonical index of all project rules — it must list every
file in `.claude/rules/`.

## Kit authoring

Kit content lives under `packages/kits/<slug>/`. Each kit:
- Has a `README.md`, `CHANGELOG.md`, and its own `.claude/` tree
- Follows semantic versioning per the CHANGELOG
- Gets tarball-packaged by `packages/kits/build-tarballs.sh`
- Ships to Supabase Storage bucket `kit-releases` under `kits/<slug>/<version>/`

New kits need a `kits` row in Supabase with `slug`, `lemon_squeezy_product_id`, and
pricing fields. The `/api/v1/licenses/verify` endpoint relies on that mapping.

## Adding a new rubric check

1. Edit `packages/config/rubric.yaml`. Follow the existing schema.
2. Add or extend a fixture under `tests/fixtures/rubric/setups/` that triggers the check.
3. Update that fixture&apos;s `expected.json` with your new `check_id`.
4. Run `pnpm --filter @rulepack/web test -- rubric-contract` — fixtures must stay
   self-consistent.
5. Commit with `feat(rubric): SEC-11 detect foo`.

## Adding a new content generator

1. Create `packages/content-pipeline/src/generators/<name>.ts` implementing the
   `ContentGenerator<TPayload>` interface.
2. Add a unit test that hits `generate()` with a stub context.
3. Register it in `packages/content-pipeline/src/generators/index.ts`.
4. Add the format to the `ContentFormat` enum in `packages/db/src/types.ts` and
   the Supabase migration.
5. Add the format to the `formats` array in
   `apps/web/src/inngest/functions/content-extract.ts`.

## Anti-vibe-coding

- Spec before code for anything &gt; 2h of work
- Tests are never deleted to make a build green
- One session = one feature
- Every commit message answers "why"

## Kill-gates

The project operates on binary kill-gates. See `MANUAL-TODO.md` and the plan file
at `~/.claude/plans/gut-wir-ind-vectorized-stallman.md`. Never override a gate by
rationalization. If a gate fails: stop, document, reassess.
