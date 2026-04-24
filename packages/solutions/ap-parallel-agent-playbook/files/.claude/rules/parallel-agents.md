# Parallel sub-agents — when to fan out

## The rule

Before starting any research task bigger than a single file lookup, ask:
"Can I split this into independent branches and hand each one to its own
sub-agent?" If yes, do it — in a single assistant turn, spawn all the
sub-agents in parallel via the Task tool.

Sequential sub-agents are almost always the wrong default. Each sub-agent
has its own context window, so fanning out is not just faster — it keeps the
main thread's context clean.

## When NOT to fan out

- The sub-tasks depend on each other (B needs A's result).
- A single grep or file read answers the question.
- The overhead of describing five sub-task prompts exceeds the work.
- You're making one pinpoint edit — just do it.

## Default fan-outs

Three scenarios come up often enough to memorise. For each, the main thread
spawns the listed sub-agents in parallel and synthesises their findings.

### Feature planning (new feature from a spec)

- **Codebase scan** — one sub-agent reads the relevant modules and reports
  where the new feature will plug in, and which tests already cover the area.
- **External research** — one sub-agent searches the open web / docs for
  prior art, known pitfalls, and reference implementations.
- **Design draft** — one sub-agent drafts the implementation plan (file
  list, interface sketch, rollout order) based on the rule-of-thumb style
  used in this repo.

Synthesise: take the codebase facts, constrain the design draft with them,
and drop the external research into the "references" section of the plan.

### Bug diagnosis (stack trace or flaky test)

- **Root-cause analysis** — one sub-agent gets the stack trace / failing
  test and produces the top-three hypotheses with evidence from the code.
- **Log analysis** — one sub-agent reads the last N minutes of logs and
  flags anomalies (errors, retries, latency spikes) that correlate.
- **Recent changes** — one sub-agent runs `git log` on the affected files
  for the last two weeks and summarises which commits are plausibly at
  fault.

Synthesise: intersect the three results. The overlap is usually the fix.

### Competitive / landscape analysis

- **One sub-agent per competitor.** Each reports: product scope, pricing,
  positioning, latest public move, and the two-sentence "why they'd
  beat us / why they won't".

Synthesise: a side-by-side table plus a short "where we're exposed" note.

## Execution mechanics

- Spawn all sub-agents in the **same assistant message** (one tool-calls
  block, multiple `Task` calls). Claude Code runs them concurrently.
- Prefer the `general-purpose` sub-agent type unless the repo has defined
  more specific roles under `.claude/agents/`. Do NOT invent sub-agent
  type strings — only pass a type that has actually been registered.
- Make every sub-agent prompt a self-contained brief: scope, inputs,
  expected output shape, and how much detail is needed. Sub-agents
  cannot ask follow-up questions.
- Max five parallel sub-agents per message. Beyond that, the synthesis
  step eats the savings.

## Anti-patterns

- Spawning a sub-agent for a 30-second task the main thread could do
  inline.
- Fanning out **dependent** work — if sub-agent B needs A's result, run
  them sequentially.
- Asking each sub-agent to "also do the synthesis" — synthesis is the
  main thread's job, by design.
- Letting five sub-agents each write files — merge conflicts and partial
  state. Have sub-agents *report*; have the main thread *write*.

## /parallel

A slash command ships with this rule: typing `/parallel` asks Claude to
list the fan-out branches for the current task *before* starting work. Use
it whenever you catch yourself about to do something sequentially that has
independent parts.
