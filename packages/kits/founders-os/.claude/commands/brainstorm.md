---
name: brainstorm
description: Structured divergence + convergence on a topic. Socratic-first.
---

# /brainstorm <topic>

Generate options, then narrow. Never jump to a single "best" answer without the divergence step.

## Process

### Phase 1 — Divergence (don't skip)

1. Restate the topic in one sentence, using only the user's words plus minimal connective tissue.
   Confirm understanding.
2. Generate **at least 7 distinct options** for the topic. Each option is 1-2 sentences.
   Options should span a wide space — include at least one that feels wrong, one that is
   obvious, and one that is weird.
3. Format as a numbered list. Don't rank yet.

### Phase 2 — Socratic interrogation

For each top 3-5 options (roughly whichever the user gravitates to), ask one hard question per
option. Good questions:

- "What must be true for this to work?"
- "Who loses if this succeeds?"
- "What's the cheapest test?"
- "When will you regret not doing X instead?"

### Phase 3 — Convergence

Summarize:
- Best option given the user's stated constraints
- Second option (hedge)
- What to kill (clearly worse, now obvious)
- What to defer (interesting, needs more info)

Write the output to `~/vault/02-Projects/<ProjectName>/Brainstorms/YYYY-MM-DD-<topic-slug>.md`.

## What NOT to do

- Don't start with a recommendation before divergence.
- Don't skip phase 2 because the user looks excited about one option — that's exactly when
  challenge is needed.
- Don't recommend "do all of them" — that's divergence without convergence.

## Output format

```
## Topic
<restated topic>

## Options
1. …
2. …
…

## Sharp questions
- For option X: …
- For option Y: …

## Recommendation
Best: <option N> because <reason>
Hedge: <option M>
Kill: <option K>
Defer: <option D>

## Decision
(blank — for the user to fill after reflection)
```
