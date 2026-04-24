---
name: journal
description: Create or append to today's founder daily note in vault
---

# /journal

Open today's daily note. If it doesn't exist, create from the template. If it does, append a
timestamped entry.

## Path

`~/vault/01-Daily/YYYY/MM-Month/YYYY-MM-DD.md`

(where Month is zero-padded with its name, e.g. `04-April`)

## Template (first-time creation)

```markdown
---
type: daily
status: active
date: YYYY-MM-DD
tags: [daily]
---

# YYYY-MM-DD — <weekday>

## Top 3 intentions

1.
2.
3.

## Notes

## Decisions

## Blockers

## End-of-day reflection
```

## Append mode

If the note exists, ask the user where to append:
- "Under Notes?" (default)
- "Under Decisions?"
- "End of file with timestamp heading?"

Then append cleanly. Don't rewrite the whole file.

## Output

After creating or updating, show the user the final note path + a brief summary of what was
added.

## Tie-in with `/session-end`

The session-end hook looks for today's journal file and appends session learnings there. If
this command is called explicitly, it supersedes that auto-append — the user is in control.
