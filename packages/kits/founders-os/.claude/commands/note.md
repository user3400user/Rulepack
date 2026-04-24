---
name: note
description: Quick-capture a fleeting thought to the vault inbox
---

# /note

Low-friction brain dump. One idea, one paragraph, done.

## Path

`~/vault/00-Inbox/YYYY-MM-DD-<slug>.md`

(slug is a short machine-readable version of the user's first line)

## Template

```markdown
---
type: inbox
status: unprocessed
date: YYYY-MM-DD
tags: []
---

# <first line as title>

<body>

---

Source: $ARGUMENTS
```

## Process

1. Take `$ARGUMENTS` (everything the user typed after `/note`) as the body.
2. Derive a 3-5 word slug from the first line.
3. Write the file.
4. Show path. Don't ask follow-up questions — the whole point is it's fleeting.

## Weekly processing

Inbox is processed every Sunday (`/vault-review` in a future kit). Until then, notes live
here without judgement.
