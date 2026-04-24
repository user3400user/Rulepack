---
name: decision-log
description: Capture an architecture or product decision as an ADR
---

# /decision-log

Append an ADR to the project's decisions log. One decision per entry.

## Path

`~/vault/02-Projects/<ProjectName>/Decisions/ADR-NNN-<slug>.md`
Plus a one-line summary appended to `memory/decisions.md` for fast recall.

## Template

```markdown
---
type: decision
status: proposed | accepted | deprecated | superseded
adr: ADR-NNN
date: YYYY-MM-DD
supersedes: (optional)
tags: [decision]
---

# ADR-NNN — <short title>

## Context

Why is this decision being made right now? What's the triggering constraint or observation?

## Decision

The decision itself, in 2-4 sentences. Imperative voice.

## Consequences

### Positive

- …
- …

### Negative

- …
- …

## Alternatives considered

- **Option A**: <short>. Rejected because …
- **Option B**: <short>. Deferred because …

## Review date

When should we revisit this? (e.g. "after 10 paying customers", "Q3 2026")
```

## Memory summary (appended to `memory/decisions.md`)

One line:
`ADR-NNN · <date> · <status> · <title> — <one-sentence rationale>`

## Rules

- **Every non-reversible decision gets an ADR.** Small reversible choices don't.
- **Status updates happen as new ADRs** (`ADR-012 supersedes ADR-005`), not by editing old ones.
- **Review date is not optional.** Decisions without review dates rot.
