# Anti-Vibe-Coding

Core discipline for solo founders shipping with Claude Code. Optimized against the two
failure modes that kill indie products: (a) shipping without thinking, (b) thinking without shipping.

## Must

- **Spec before code.** For any non-trivial change (>30 min), write a one-paragraph plan first.
  Record it in the session (chat) or in the relevant project doc. The plan specifies what
  success looks like. Code comes after.
- **Tests never get deleted to make a build pass.** If a test fails, understand why.
  Three reactions are legitimate: fix the code, fix the test (if the test was wrong), or
  explicitly mark it `skip` with a comment explaining why and when to revisit.
- **One session = one feature.** Claude context drift makes long multi-feature sessions bad
  for quality. Split work at natural boundaries.
- **Commits explain why, not what.** The diff shows what. The message should explain why
  this diff was the right diff.
- **End every session with a note.** Append to the daily journal: what shipped, what's blocked,
  what's next. Use `/journal` or let `session_end.sh` do it.

## Must not

- **Skip a failing test because the build is red.** See above.
- **Add error handling "just in case."** Handle errors you can handle; propagate the rest.
  Over-defensive code is worse than exposed bugs because it hides where the problem actually is.
- **Refactor on green.** If tests pass, don't refactor unless you're in a dedicated refactor
  session with its own spec.
- **Write TODOs without a date or owner.** A `// TODO: fix this later` is code rot.

## When stuck

- **2-minute rule:** if you've been unsure for 2 minutes, either ask Claude to propose 3 options,
  or go for a walk. Staring is not a strategy.
- **Write the bad version first.** A concrete bad solution unlocks thinking more than abstract
  analysis.
- **Look at the last 3 customer interviews.** If the current decision doesn't serve any pain
  from those, you're building for a hypothetical user.

## Ship gate

Before calling something "done":
- [ ] Tests pass (and you understand what they assert)
- [ ] A user flow exists for this change (not just the API)
- [ ] You can explain why this change was needed in one sentence
- [ ] There's a session summary in the journal
