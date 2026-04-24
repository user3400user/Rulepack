---
name: customer
description: Interview template with pain-WTP-DM structure. Run IMMEDIATELY after every discovery call.
---

# /customer <name>

Create a customer interview note. **Run this right after the call — memory fades within 20
minutes.**

## Path

`~/vault/02-Projects/<ProjectName>/Customers/<CompanySlug>.md`

If the file already exists, open it and add a new dated section rather than creating a duplicate.

## Template

```markdown
---
type: customer
status: active
stage: discovery | demo | trial | paying | lost
date: YYYY-MM-DD
segment: <role/industry>
tags: [customer, <segment-tags>]
---

# <Company Slug>

## Context
- Role / title:
- Team size:
- Current tools:
- Stage of company:

## Pain (verbatim quotes, not paraphrases)
- "…"
- "…"
- "…"

## Willingness to pay
- Budget signal:
- "I'd buy if…" phrases:
- Objections mentioned:

## Decision-maker signal
- Who signs the contract?
- Who blocks it?
- Timeline?

## Next step
- Action owner:
- Action:
- Due:

## Raw notes
…
```

## Rules

- **Quotes over paraphrases.** Write what the customer actually said, in their exact words,
  even if ungrammatical. Paraphrase loses the signal.
- **Run immediately after the call**, not tomorrow. Hours matter.
- **Link to the project MOC**: add an entry in `MOC-<Project>.md` with `[[<Company-Slug>]]`.
- **Stage is one word.** Update it each time the relationship changes.

## Why this exists

First-5-customer conversations are the highest-leverage signal any startup gets. Losing them
to bad notes is an expensive mistake. This command is the cheapest insurance.
