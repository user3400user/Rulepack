# ap-parallel-agent-playbook

A rule file and `/parallel` slash command that teach Claude Code when to fan
work out across multiple sub-agents in one turn instead of serialising through
everything. Addresses the single most common anti-pattern in agent usage: a
10-minute task becomes a 40-minute task because each research branch ran
sequentially in the main thread.

## What this installs

```
.claude/rules/parallel-agents.md
.claude/commands/parallel.md
```

`.claude/rules/*.md` is auto-loaded as part of Claude Code's project context,
so the rule is in effect from the next session start — no settings.json wiring
needed.

## Install

```bash
./install.sh /path/to/your/project
```

Idempotent — re-runs overwrite both files.

## Usage

- **Implicit:** the rule is loaded from `.claude/rules/`. Claude sees it
  on every session start and applies it to research tasks by default.
- **Explicit:** type `/parallel` when you notice Claude about to
  serialise obvious independent branches. It forces Claude to sketch the
  fan-out plan before starting.

## What the rule covers

Three default fan-outs with concrete sub-agent prompts:

1. **Feature planning** — one sub-agent for the codebase scan, one for
   external research, one for the design draft.
2. **Bug diagnosis** — one for root-cause hypotheses, one for log
   analysis, one for recent-changes scan.
3. **Competitive analysis** — one sub-agent per competitor.

Plus the anti-patterns: fanning out dependent work, spawning sub-agents for
30-second tasks, letting five sub-agents all write files.

## Verify

```bash
ls .claude/rules/parallel-agents.md   # exists
ls .claude/commands/parallel.md       # exists
```

In a fresh session, type `/parallel` on an obviously-branched task (e.g. "plan
a new endpoint and its tests") and confirm Claude produces a fan-out sketch
before starting work.

## Notes

- The rule tells Claude to prefer the `general-purpose` sub-agent unless
  more specific agents are registered in `.claude/agents/`. It
  deliberately does **not** list invented sub-agent type strings — if a
  team has specialised agents registered locally, the rule defers to
  them.
- Sub-agents cannot ask follow-up questions. Each prompt must be
  self-contained. The rule makes that explicit so Claude stops assuming
  it can hand off open-ended work.
- Cap: five parallel sub-agents per message. Beyond that, the synthesis
  cost eats the parallelism savings.
