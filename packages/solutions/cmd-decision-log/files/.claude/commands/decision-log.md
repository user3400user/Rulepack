---
description: Capture an architecture or product decision as an ADR in docs/decisions/
---

You are about to write an Architecture Decision Record. Follow the template
and be concrete — ADRs that waffle are useless a year later.

## Steps

1. Figure out the next ADR number by listing `docs/decisions/` and picking
   `max(existing) + 1`, zero-padded to four digits. If the directory is empty
   or missing, start at `0001`.
2. Derive a slug from the decision title: lowercase, hyphenated, ASCII only.
3. Create `docs/decisions/<NNNN>-<slug>.md`. If `docs/decisions/_template.md`
   exists, copy its body as the starting point; otherwise, use the template
   inlined below.
4. Fill in every field. If a field genuinely doesn't apply, write
   `n/a — <reason>`, never leave it blank.
5. Reply with the file path and a two-line summary. Do not paraphrase the
   decision back at the user — they just wrote it.

## Template (used if `_template.md` is missing)

```markdown
---
id: <NNNN>
title: <short title>
status: proposed       # proposed | accepted | rejected | superseded | deprecated
date: <YYYY-MM-DD>
deciders:
  - <name or role>
supersedes: []
superseded_by: []
tags: []
---

# <NNNN> — <title>

## Context
What is the issue that motivates this decision? State the problem, the forces
at play, and the constraints. 3–8 sentences.

## Decision
What is the change that we're making? One paragraph, active voice.

## Alternatives considered
- **<Option A>** — why rejected.
- **<Option B>** — why rejected.

## Consequences
Positive, negative, and neutral outcomes that follow from the decision.
List the ones that will bite us in 6+ months if we forget them.

## References
- Links to docs, PRs, or discussions.
```

## Writing rules

- The decision section is the point of the document. It should survive after
  everything else gets out of date.
- "Consequences" is where ADRs earn their keep — list the trade-offs we're
  signing up for, not only the wins.
- Status `proposed` is fine. Don't force `accepted` if the team hasn't agreed.
