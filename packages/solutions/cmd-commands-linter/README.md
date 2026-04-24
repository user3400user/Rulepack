# cmd-commands-linter

A standalone CI/lint script that audits `.claude/commands/*.md` files for
three quality failures. Not a hook — run it from CI or manually.

Addresses:

- **CMD-01** — every command file has a non-empty `description:` line in
  YAML frontmatter. Without it, the command is harder to surface in
  `/help` and Claude has less context for auto-invocation.
- **CMD-02** — every command file has an `## Arguments`, `## Usage`, or
  `## Examples` section AND at least one fenced code block (``` or ~~~).
  Commands without an example get misused.
- **CMD-03** — command filename slug does NOT collide with a Claude Code
  built-in slash command. Built-ins take precedence; your file is
  shadowed and silently never runs.

## What this installs

```
.claude/scripts/lint_commands.sh          (the linter)
.claude/commands/good-example.md          (reference that passes its own lint; only if missing)
```

## Install

```bash
./install.sh /path/to/your/project
```

Re-runs overwrite the linter; the example is seeded only on first install.

## Usage

```bash
# Lint every .claude/commands/*.md in the repo:
./.claude/scripts/lint_commands.sh

# Lint specific files:
./.claude/scripts/lint_commands.sh .claude/commands/feature.md .claude/commands/fix.md
```

Exits 1 on any violation, 0 if clean. Wire it into a CI step.

## Built-in collision list

Source: <https://code.claude.com/docs/en/commands> (verified 2026-04-25).

The linter flags a command file whose slug (filename without `.md`,
lowercased) matches any of these Claude Code built-ins:

```
add-dir, agents, batch, branch, btw, chrome, clear, color, compact, config,
context, copy, cost, debug, desktop, diff, doctor, effort, exit, export,
fast, feedback, focus, fork, heapdump, help, hooks, ide, init, insights,
keybindings, login, logout, loop, mcp, memory, mobile, model, new, passes,
permissions, plan, plugin, powerup, privacy-settings, quit, recap,
release-notes, reload-plugins, rename, reset, resume, review, rewind,
routines, sandbox, schedule, security-review, settings, skills, stats,
status, statusline, stickers, tasks, theme, tui, upgrade, usage, voice
```

Notable non-built-ins that people might *think* are built-in but aren't:
`install`, `deploy`, `test`, `lint`, `commit`, `app`, `bug`, `continue`,
`android`, `ios`, `ship`. Those are safe to claim.

Claude Code does ship the hyphenated commands `/install-github-app` and
`/install-slack-app`, but plain `install` is not shipped on its own — so a
custom `install.md` command is allowed.

If you believe a word above actually IS a built-in (maybe a new shipped
command since 2026-04-25), re-verify against `/docs/en/commands` and open
a PR — the list is deliberately conservative to keep false-positives low.

## Verify

Happy path — the shipped example passes every check:

```bash
./.claude/scripts/lint_commands.sh .claude/commands/good-example.md
echo "exit=$?"   # expect 0
```

Sad path — a command that collides with `/clear`:

```bash
cat > /tmp/clear.md <<'EOF'
Custom clear command. No frontmatter.
EOF
./.claude/scripts/lint_commands.sh /tmp/clear.md
echo "exit=$?"   # expect 1; flags CMD-01 (no description), CMD-02 (no usage section), CMD-03 (collides with /clear)
rm /tmp/clear.md
```

## When NOT to use

- You only have a handful of slash commands and review every addition by
  hand. The linter is a belt-and-braces layer; hand-review is enough for
  a tiny project.
- You intentionally shadow a built-in (rare — usually a mistake, but
  technically you can suppress the CMD-03 check by not running the
  linter on that file).

## Notes

- The linter is pure bash + grep + awk. Portable to macOS and Linux.
- CMD-02 accepts ANY fenced code block anywhere in the file, plus a
  section header matching `## Arguments`, `## Usage`, `## Examples`,
  or `## Example` — the check is intentionally loose because commands
  differ wildly in shape.
- If you spot a built-in missing from the collision list, send a PR.
  Keep the list verified against the live docs and skip niche built-ins
  (setup-bedrock, setup-vertex, team-onboarding, autofix-pr) that are
  unlikely to collide with user-authored commands.
