# Memory discipline

CLAUDE.md is the project's operational memory. Treat it like a log, not a wiki.

## Learned Mistakes

- Cap: **30 entries** total.
- Format: `- [YYYY-MM-DD] CONTEXT: problem → fix`
- One line per entry. If a lesson needs a paragraph, it belongs in a doc or ADR,
  not here.
- Append-only during the session. At session end, if the count exceeds 30,
  prune the **oldest non-critical** entries first — critical entries are ones
  whose fix is not yet merged, or whose problem has recurred.

## What counts as a Learned Mistake

- Non-obvious fix (you'd get it wrong again without a note).
- Tool / framework footgun that bit you.
- A library's behaviour that contradicts its docs.
- A naming or ordering constraint in the codebase that isn't encoded in types.

What does NOT count:

- "Remember to run the tests." That's a slash command or a hook, not a memory.
- A one-time bug that can't recur.
- Praise, TODOs, or roadmap items. Those go in an issue tracker.

## Other memory rules

- Never delete a Learned Mistake during active work. Only prune at session end.
- Keep CLAUDE.md under ~250 lines. If it's longer, split sub-topics into
  `.claude/rules/*.md` and index them from CLAUDE.md.
- Do not paste stack traces, secrets, or large code blocks into CLAUDE.md.
  Link out or extract the lesson.
