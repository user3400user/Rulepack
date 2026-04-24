# Commit Safety

## Required

- Every commit has a descriptive message. No `fix`, `wip`, `update`, or single-word bodies.
- Commits are atomic — one logical change per commit. Squash before pushing if needed.
- Never commit generated files (`dist/`, `.next/`, `build/`, `*.min.js`) unless there's a very
  specific reason and an `.gitignore` entry explaining why the exception exists.
- Never commit `.env`, `.env.local`, `.env.production`, or files matching `*.pem`, `*.key`,
  `*secret*`, `*credential*`.

## Forbidden without explicit user instruction

- `--no-verify` — bypasses pre-commit hooks. If a hook is failing, investigate and fix.
- `--amend` on pushed commits — rewrites history others may have pulled.
- `git reset --hard` — destroys uncommitted work. Use `git stash` if you need a temporary
  clean tree.
- `git push --force` / `git push -f` — overwrites remote. Use `--force-with-lease` if forcing
  is unavoidable and scoped to your own branch.
- Pushing to `main` / `master` directly. Always open a pull request.

## Message format

Conventional Commits:
- `feat:` — new user-facing feature
- `fix:` — bug fix
- `refactor:` — internal change, no external behavior
- `test:` — tests only
- `docs:` — docs only
- `chore:` — dependency bumps, lint fixes, tooling

Include a body when the change is non-trivial. Focus on "why", not "what" (the diff shows what).

## Branch hygiene

- Branch names include ticket or topic: `feat/user-onboarding`, `fix/login-redirect`.
- Delete branches after merge — never leave stale `feat/*` branches.
