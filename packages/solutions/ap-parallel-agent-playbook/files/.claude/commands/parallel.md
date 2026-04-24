---
description: List the parallel sub-agent fan-out for the current task before starting work
---

Before starting the current task, pause and sketch the parallel sub-agent
fan-out. Do not begin any work until the user confirms the plan.

## Steps

1. Restate the task in one sentence.
2. Decide whether it's a fan-out candidate. A task qualifies if it has
   **two or more independent branches** (no B-needs-A dependency). If
   not, say so and ask whether to proceed sequentially — stop there.
3. If it qualifies, list each branch with:
   - A short label (e.g. "Codebase scan", "External research").
   - The sub-agent type you'd use. Prefer `general-purpose` unless a
     more specific sub-agent is registered in `.claude/agents/` for this
     repo; **do not invent sub-agent type strings**.
   - The exact prompt you'd send the sub-agent (scope, inputs, expected
     output shape).
4. Note the synthesis step: what the main thread will combine from the
   sub-agent outputs.
5. Cap the fan-out at five branches. If you'd need more, collapse the
   weakest two into the main thread.
6. Stop and wait for the user's go/no-go before spawning anything.

## Reference

See `.claude/rules/parallel-agents.md` for the three default fan-out
scenarios (feature planning, bug diagnosis, competitive analysis) and the
anti-patterns to avoid.

## Notes

- One assistant message, multiple `Task` calls — that's the concurrency
  pattern. Claude Code runs them in parallel.
- Sub-agents cannot ask follow-up questions; each prompt must be
  self-contained.
- The main thread does the synthesis. Sub-agents *report*; the main
  thread *writes*.
