# Rulepack

> Find the 10 issues in your Claude Code setup — before your team does.

Rulepack is a faceless, AI-powered setup review + solution library for Claude Code users. Upload your `.claude/` folder or a public GitHub repo, get a structured review with 5-12 findings, fix the top 3 for free, unlock the rest with Pro.

## Status

- **Phase:** 0 (Pre-Sell Validation, starts 2026-04-25)
- **Launch target:** 2026-07-18 (Week 12)
- **Primary plan:** `~/.claude/plans/gut-wir-ind-vectorized-stallman.md`

## Monorepo layout

```
apps/
  web/                 # Next.js 15 App Router — landing, shop, review, dashboard
packages/
  config/              # rubric, content-templates, scheduling, thresholds (YAML)
  content-pipeline/    # Inngest functions, generators, publishers, approval
  cli/                 # npm package @rulepack/cli — `npx rulepack install <kit>`
  db/                  # Supabase schema, migrations, typed client
supabase/
  migrations/          # timestamped SQL migrations
  seed.sql             # local-dev seed data
docs/
  idea-evolution-opus-2026-04-23.txt   # 4h concept session
  ACTIONS.md                           # manual user tasks (domain, accounts, legal)
FEATURES.md            # 12-feature spec with effect/how/KPIs
CLAUDE.md              # Claude Code project config
```

## Development

```bash
# Install
pnpm install

# Dev (web app)
pnpm dev

# Build all
pnpm build

# Lint + typecheck
pnpm lint && pnpm typecheck

# Tests
pnpm test
```

## Environment

Copy `.env.example` → `.env.local`, fill in values. See `docs/ACTIONS.md` for account setup order.

## Key constraints

- **No face, no founder name.** Brand-only distribution.
- **Separation from NexoFlow:** zero code share with `~/projects/sidehustle/`. Separate Anthropic workspace, separate billing.
- **Time cap:** HART 15h/week. Mon-Wed daytime = NexoFlow lock.
- **Kill-gates binding:** G0 (W2) · G-Acc (W5) · G-Pay (W9) · G1 (W12) · G2 (Month 6) · G3 (Month 9). See `CLAUDE.md`.

## License

Proprietary. Not for redistribution. See `LICENSE` (TBD, W1).
