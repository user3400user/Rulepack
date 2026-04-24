# Model routing

## The rule

Match the model to the task shape. Three tiers, three defaults. Override
deliberately; never drift.

Model IDs are taken verbatim from the official models overview
(<https://platform.claude.com/docs/en/about-claude/models/overview>). Use
these exact strings when calling the API or setting `ANTHROPIC_MODEL`.

| Tier | Model | API ID | API alias |
|------|-------|--------|-----------|
| Deep  | Claude Opus 4.7   | `claude-opus-4-7`               | `claude-opus-4-7` |
| Default | Claude Sonnet 4.6 | `claude-sonnet-4-6`             | `claude-sonnet-4-6` |
| Fast  | Claude Haiku 4.5  | `claude-haiku-4-5-20251001`     | `claude-haiku-4-5` |

If you're on a legacy model (Opus 4.6, Sonnet 4.5, Opus 4.5, Opus 4.1,
Sonnet 4, Opus 4), migrate. Sonnet 4 and Opus 4 are already marked
deprecated by Anthropic.

## When to pick which tier

### Opus 4.7 — use when

- Architecture decisions, ADR writing, long-form design docs.
- Complex debugging where the root cause isn't obvious from the trace.
- Security review on authentication, authorisation, or tenant-isolation
  code.
- Multi-step reasoning with cross-file dependencies.
- Any task where correctness clearly outranks latency.

### Sonnet 4.6 — use when

- Routine implementation from a clear spec.
- Writing tests when the behaviour is well-defined.
- Refactors with a known plan.
- Simple bug fixes where the stack trace points at the fix.
- Documentation writing.
- Anything where Sonnet's speed matters and the problem isn't deeply
  interconnected.

Sonnet 4.6 is the right default for most day-to-day work.

### Haiku 4.5 — use when

- Syntax checks, linter-output interpretation.
- Trivial file moves, rename-only refactors.
- Parallel fan-out: five Haiku sub-agents doing quick scans is faster
  than one Opus doing all five serially.
- Quick classification or tagging passes.
- Anything where shallow reasoning suffices and latency matters.

## When to override

- **Escalate to Opus** if the "Sonnet task" turns out to have hidden
  interdependencies or a non-obvious root cause.
- **De-escalate to Haiku** if the "Sonnet task" is really five cheap
  passes that can be parallelised.
- **Do not override to cheaper models for cost reasons alone** inside a
  single task. Pick the model that gets the job done in fewer retries;
  fewer retries is the dominant cost.

## Anti-patterns

- Using Opus for a typo fix. It works, but latency hurts flow.
- Using Haiku for multi-file refactors. It'll compile but miss
  consequences.
- Chaining Haiku -> Sonnet -> Opus on the same task. Pick once; if you
  need to re-ask on Opus, restart with clean context.
- Referring to models by marketing names in code. Always use the API ID
  or alias above.

## Legacy model mapping

If a downstream system is pinned to a legacy model, migrate to the
current generation on the next release:

| Legacy              | Migrate to          |
|---------------------|---------------------|
| `claude-opus-4-6`   | `claude-opus-4-7`   |
| `claude-sonnet-4-5` | `claude-sonnet-4-6` |
| `claude-opus-4-5`   | `claude-opus-4-7`   |
| `claude-opus-4-1`   | `claude-opus-4-7`   |
| `claude-sonnet-4-0` | `claude-sonnet-4-6` |
| `claude-opus-4-0`   | `claude-opus-4-7`   |

Consult the deprecation notice before migrating production traffic:
<https://platform.claude.com/docs/en/about-claude/model-deprecations>.

## /model-check

A slash command ships with this rule: typing `/model-check` asks Claude
to name which model it would use for the current task and justify the
choice against the tiers above. Use it any time you're about to start a
multi-hour piece of work.
