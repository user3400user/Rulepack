---
name: security-audit
description: Walk the codebase for common security leaks and stale guardrails
---

# /security-audit

Run a structured audit over the current repo. Produce a report, not a fix — the user decides
what to do with each finding.

## Checks to run

### 1. Secrets in source tree
- Grep for patterns: `sk-ant-`, `sk-[A-Za-z0-9]{40,}`, `ghp_`, `AKIA`, `xoxb-`, `eyJ`.
- Skip `node_modules`, `.next`, `dist`, `build`, `*.lock`.
- For each hit: file, line, redacted preview (first 4 chars + `…`).

### 2. .env files committed
- Check `git ls-files` for any `.env*` file.
- Check `.gitignore` includes `.env`, `.env.local`, `.env.*.local`.

### 3. Hook / settings integrity
- Is `dangerouslyDisableSandbox` set in `.claude/settings.json`? If yes → critical finding.
- Do hook scripts start with `set -euo pipefail`?
- Is `pre_tool_use_bash.sh` executable?

### 4. Missing allowlists
- Does `settings.json` have an `allow`/`deny` block under `permissions`?
- If yes: are there obviously unsafe entries (`Bash(sudo:*)`, `Bash(rm -rf /:*)`)?

### 5. Commit hygiene
- Is the last push to main direct (not via PR)?
- Are there any commits with message body < 10 chars?

### 6. Dependency red-flags
- If `package.json` exists: scan for packages on OSV known-vulnerable list (if
  `npm audit --json` is available, use that; otherwise skip).

## Output format

Markdown report:

```
# Security Audit — <repo>

Severity summary: X critical, Y high, Z medium, W info

## Critical (X)

- **Finding title** — `file:line`
  Evidence: <redacted snippet>
  Suggested fix: <one line>

...
```

Save to `docs/audits/YYYY-MM-DD.md` when the user confirms.

## What NOT to do

- Don't auto-fix. The user reviews each finding.
- Don't commit the report without the user asking.
- Don't include unredacted secret material in the report — even in private repos.
