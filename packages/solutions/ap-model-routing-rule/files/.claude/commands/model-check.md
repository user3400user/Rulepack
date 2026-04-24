---
description: Justify the model choice for the current task against the model-routing rule
---

Before starting real work on the current task, pick a model and justify the
choice against `.claude/rules/model-routing.md`. Do not begin work until the
user confirms the choice.

## Steps

1. Restate the current task in one sentence.
2. Classify it against the three tiers from the rule:
   - **Deep** — strategic, multi-step, cross-file, correctness-over-latency.
   - **Default** — routine implementation, clear spec, documented refactor.
   - **Fast** — syntax, renames, parallel cheap passes, shallow
     classification.
3. Name the model you'd use. Use the exact API ID or alias:
   - `claude-opus-4-7`
   - `claude-sonnet-4-6`
   - `claude-haiku-4-5-20251001` (alias `claude-haiku-4-5`)

   **Do not invent model strings.** If the task genuinely needs a variant
   not listed here, say so explicitly and cite
   <https://platform.claude.com/docs/en/about-claude/models/overview>.
4. Justify the choice in two lines: the tier-match reason + one risk (the
   case where you'd escalate or de-escalate mid-task).
5. Stop and wait for the user's go/no-go before proceeding.

## Reference

See `.claude/rules/model-routing.md` for the full rule, including the
legacy-model migration table and the anti-patterns list.

## Notes

- If the task is an explicit one-liner ("fix this typo"), just do it —
  model-check is for tasks big enough that the wrong tier costs real
  time.
- Don't chain Haiku -> Sonnet -> Opus on the same task. Pick once. If
  the first tier fails, restart with clean context on the higher tier.
