---
name: secret-scan
description: Fast regex-only secret scan over staged changes
---

# /secret-scan

Scan staged files (or a given set) for secret-shaped strings. Regex only, no LLM — runs in a
second, suitable for pre-commit.

## Args

- `--staged` (default): only scan `git diff --cached --name-only`
- `--all`: scan all tracked files
- `--files <glob>`: scan matching files

## Patterns

Same as `post_tool_use_edit.sh`:

```
sk-ant-[A-Za-z0-9_-]{20,}
sk-[A-Za-z0-9]{40,}
ghp_[A-Za-z0-9]{36}
github_pat_[A-Za-z0-9_]{50,}
AKIA[0-9A-Z]{16}
xoxb-[0-9]{10,}-[A-Za-z0-9]{24,}
eyJ[A-Za-z0-9_.-]{40,}
```

Skip lines containing `rulepack-secret-scan:ignore`.

## Behavior

- Print matches to stderr with file, line, redacted preview.
- Exit 1 if any match (so pre-commit hook can block).
- Exit 0 if clean.

## Output

```
✗ Possible secrets in staged changes:

  src/config.ts:42  sk-a…(redacted)…
  apps/web/.env:3   ghp_…(redacted)…

Rotate these and remove from the diff before committing.
```

## Usage in pre-commit hook

```bash
#!/usr/bin/env bash
/secret-scan --staged || exit 1
```
