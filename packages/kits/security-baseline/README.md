# Security Baseline

**Target audience:** solo developers and small teams using Claude Code on shared machines.
**What it does:** blocks the most common ways Claude Code setups leak credentials, run
destructive commands, or disable sandboxing.

## What's inside

### Rules (`.claude/rules/`)
- `security.md` — absolute prohibitions, scoping guidance, credential handling
- `commit-safety.md` — commit message discipline, no `--no-verify`, no force-push to main
- `destructive-commands.md` — guardrails for `rm -rf`, `git reset --hard`, `dropdb`

### Hooks (`.claude/hooks/`)
- `pre_tool_use_bash.sh` — destructive-command gatekeeper with explicit allowlist
- `post_tool_use_edit.sh` — scans edits for newly-introduced secrets

### Commands (`.claude/commands/`)
- `/security-audit` — walks the codebase for common leaks
- `/secret-scan` — fast regex check, no LLM, for pre-commit use
- `/rollback-safe` — undoes the last Claude-made change after verification

### Settings (`.claude/settings.json`)
Baseline `settings.json` with `dangerouslyDisableSandbox: false` (explicitly), reasonable
allowlist, and the hooks wired up above.

## Install

```bash
npx rulepack-cli@latest install security-baseline --license <your-key>
```

## What's changed after install

| File | Action |
|------|--------|
| `.claude/settings.json` | Merged; kept yours, added missing keys |
| `.claude/rules/security.md` | Created |
| `.claude/rules/commit-safety.md` | Created |
| `.claude/rules/destructive-commands.md` | Created |
| `.claude/hooks/pre_tool_use_bash.sh` | Created, `chmod +x` |
| `.claude/hooks/post_tool_use_edit.sh` | Created, `chmod +x` |
| `.claude/commands/security-audit.md` | Created |
| `.claude/commands/secret-scan.md` | Created |
| `.claude/commands/rollback-safe.md` | Created |

If any of these files already exist, the installer prompts you — it won't overwrite silently.

## First-run check

After install, run:

```
/security-audit
```

Claude will walk your repo for leaks and stale guardrails. If it finds nothing, the kit is doing
its job.

## Questions

- Something wasn't clear? Email hello@rulepack.io.
- Something broke? We refund within 30 days, no questions asked.
