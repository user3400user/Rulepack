---
description: Reference command that passes lint_commands.sh — copy this shape for new commands.
---

A minimal custom slash command that passes every check in
`lint_commands.sh`: it has a non-empty `description:` in YAML frontmatter
(CMD-01), an `## Arguments` section with a fenced example (CMD-02), and a
non-colliding filename (CMD-03 — `good-example` is not a Claude Code
built-in).

## What it does

Prints a one-line summary of the current git branch and the working tree
status. That's it. The purpose is to demonstrate the command-file shape,
not to be useful.

## Arguments

This command takes no arguments.

```text
/good-example
```

If you wanted to accept arguments, you'd document them here — slash
commands receive the rest of the user's line as `$ARGUMENTS` when they
run, so a usage line like `/good-example <focus>` would expand to
`$ARGUMENTS = "<focus>"`.

## Steps

1. Run `git branch --show-current`.
2. Run `git status --short`.
3. Reply with a one-liner: "on `<branch>`, <N> tracked changes, <M>
   untracked."

## Notes

- Keep command files short. One task per command; split if you find
  yourself adding a second unrelated section.
- The filename is the command slug. `good-example.md` becomes
  `/good-example`. Avoid single-word names that collide with Claude Code
  built-ins (`/help`, `/clear`, `/model`, etc.) — the linter flags those.
