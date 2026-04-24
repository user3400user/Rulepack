# rul-rules-style-lint

A `PostToolUse(Edit)` hook that lints `.claude/rules/*.md` files for two
quality markers that reliably slip past manual review:

1. **RUL-01** — line count `> 300`. Rules that long stop being read.
2. **RUL-05** — weak-language markers: `should`, `try to`, `maybe`,
   `if possible`. Rules that hedge get ignored.

The hook is **observational, not blocking**. PostToolUse fires after the edit
has happened; a stderr warning is surfaced to the user, but the edit stands.
A companion standalone script `_lint.sh` is also installed so you can wire
the same checks into CI (where you probably *do* want it to fail the build).

## What this installs

```
.claude/hooks/lint_rules.sh
.claude/rules/_lint.sh
.claude/rules/example-good-rule.md   (only if missing — target-style reference)
```

Plus a settings.json fragment you need to merge manually:

```json
{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "Edit|Write|MultiEdit",
        "hooks": [
          { "type": "command", "command": ".claude/hooks/lint_rules.sh" }
        ]
      }
    ]
  }
}
```

## Install

```bash
./install.sh /path/to/your/project
```

Idempotent — re-runs overwrite both scripts. The example rule file is only
seeded on first install.

## Usage

### As a hook

After wiring the settings.json fragment above, every edit to
`.claude/rules/*.md` triggers the linter. Violations print to stderr,
prefixed with `[lint-rules]`, and Claude Code surfaces them in the
transcript.

### From CI or manually

```bash
# Lint every .claude/rules/*.md under the current repo:
.claude/rules/_lint.sh

# Lint specific files:
.claude/rules/_lint.sh .claude/rules/security.md .claude/rules/testing.md
```

Exits `1` if any violation is found, `0` if clean. Wire it into your CI.

## Verify

Happy path:

```bash
.claude/rules/_lint.sh .claude/rules/example-good-rule.md
echo "exit=$?"   # expect 0
```

Sad path — add `try to` to a rule file and re-run:

```bash
echo "You should try to do things." > .claude/rules/bad.md
.claude/rules/_lint.sh .claude/rules/bad.md
echo "exit=$?"   # expect 1; two violations flagged (should, try to)
rm .claude/rules/bad.md
```

Hook dry-run:

```bash
printf '%s' '{"hook_event_name":"PostToolUse","tool_name":"Edit","cwd":"'$PWD'","tool_input":{"file_path":"'$PWD'/.claude/rules/example-good-rule.md"}}' \
  | .claude/hooks/lint_rules.sh
echo "exit=$?"   # expect 0 (clean example), no stderr
```

## Notes

- The hook reads the payload from **stdin** as JSON. It does **not** rely on
  any per-edit environment variables — those aren't part of the real Claude
  Code hook contract.
- Fenced code blocks (```` ``` ````) are stripped before scanning, so quoted
  examples of bad language inside a rule don't trigger false positives.
- PostToolUse exit `2` does **not** block the edit — Claude Code treats
  PostToolUse as observational. Keep the hook at exit `0` unless the script
  itself errors. If you want edits blocked on weak language, wire the same
  checks into a `PreToolUse(Edit)` hook instead — but that's usually too
  aggressive; warnings are the right default here.
- RUL-05's pattern list is deliberately small. Add more if your team
  has its own weasel words, but keep the list short so false positives
  stay rare.
