# ap-model-routing-rule

An opinionated rule that says which Claude model to use for which task shape —
Opus for strategic / multi-step reasoning, Sonnet for routine implementation,
Haiku for fast shallow passes — plus a `/model-check` slash command that
forces Claude to justify the choice before starting real work.

Model IDs are taken verbatim from
<https://platform.claude.com/docs/en/about-claude/models/overview>. No
invented strings; includes the legacy-model migration table.

## What this installs

```
.claude/rules/model-routing.md
.claude/commands/model-check.md
```

`.claude/rules/*.md` is auto-loaded by Claude Code, so the rule is in effect
from the next session start.

## Install

```bash
./install.sh /path/to/your/project
```

Idempotent — re-runs overwrite both files.

## Usage

- **Implicit:** the rule is in context every session; Claude consults it
  when choosing how to approach a task.
- **Explicit:** type `/model-check` when you're about to start a
  multi-hour task and want Claude to state its tier assumption out loud.

## What the rule covers

- Three tiers with concrete task examples for each.
- When to escalate to Opus mid-task (hidden interdependencies surface).
- When to de-escalate to Haiku (five cheap parallel passes).
- A migration table from legacy model IDs (`claude-opus-4-6`,
  `claude-sonnet-4-5`, etc.) to current ones.
- The three main anti-patterns: Opus-for-typos, Haiku-for-multifile-
  refactors, and Haiku-Sonnet-Opus chaining on the same task.

## Verify

```bash
ls .claude/rules/model-routing.md       # exists
ls .claude/commands/model-check.md      # exists
```

In a fresh session, type `/model-check` on a non-trivial task and confirm
Claude names an exact API ID (e.g. `claude-opus-4-7`) and justifies the
choice in two lines.

## Notes

- The rule lists model IDs as published on the docs page at the time
  this solution was authored. Anthropic publishes new generations
  regularly; when a new one lands, update the table in
  `.claude/rules/model-routing.md` and bump this solution's version.
- Sonnet 4 and Opus 4 are already marked deprecated by Anthropic. If
  the rule ever gets out of sync, cross-check
  <https://platform.claude.com/docs/en/about-claude/model-deprecations>.
- The rule deliberately refuses to make cost the primary routing
  signal. Fewer retries is the dominant cost; picking the right model
  first is usually cheaper than picking the cheap model twice.
