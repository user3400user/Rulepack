# <project-name>

One-line elevator pitch. Replace this with what the project actually does.

## Stack

- Language / runtime:
- Framework:
- Database:
- Infra:
- Test:

(Trim aggressively. If Claude can't figure out a dep from reading a file, note it here. Otherwise skip.)

## Project structure

```
apps/       — deployables
packages/   — libraries
scripts/    — one-offs, ops
docs/       — ADRs, runbooks, specs
```

Use the real top-level layout; the tree above is a placeholder.

## Rules (auto-loaded from `.claude/rules/`)

- `memory-discipline.md` — Learned Mistakes cap + pruning protocol
- (add more as you create them)

## Commands

```bash
# build / test / run — whatever you use every day
pnpm build
pnpm test
```

## Current state

Describe the active branch / next milestone / blocker in <5 lines. Nothing
philosophical. Operational only.

## Learned Mistakes

Append-only log, capped at 30 entries. Oldest non-critical entries are
pruned in the same turn that adds a 31st. Format:

`- [YYYY-MM-DD] CONTEXT: problem → fix`

Examples (delete after you have real ones):

- [2026-04-25] TESTS: `pytest` hangs when fixture leaks a DB conn → add `autouse` cleanup fixture.
- [2026-04-25] BUILD: `pnpm install` fails offline because a postinstall hits the network → pin `--offline` in CI.

<!-- LEARNED_MISTAKES_CAP=30 -->
