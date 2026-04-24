---
name: session-end
description: End a Rulepack work session with state capture, commit, and kill-gate progress check
---

# /session-end

Wrap up the current Rulepack work session. Preserve state, check gates, auto-commit if safe.

## Steps

1. **Time-check** — verify it's not Mon-Wed 06-18 CH time (NexoFlow lock). If it is, warn the user and ask before continuing.
2. **Separation-check** — grep diff for any path containing `sidehustle/`. If found, abort and flag.
3. **Status summary** — produce:
   - Hours worked this session (ask user if no tracker)
   - Cumulative hours this week (check `~/.claude/projects/-home-el-p-projects-rulepack/memory/time_log.md`)
   - Current kill-gate and days remaining
   - Features touched
4. **Memory update** — write new learnings to `memory/session_learnings.md` if any surfaced.
5. **Vault update** — write daily note in `~/vault/02-Projects/Rulepack/01-Daily/YYYY-MM-DD.md` with: intent, done, blocker, next.
6. **Test gate** — run `pnpm test && pnpm typecheck && pnpm lint`. If any fail, stop.
7. **Commit** — if tests green and diff looks clean, auto-commit with format `feat|fix|chore: <one-line summary>` OR prompt user for message if unsure.
8. **Kill-gate report** — if approaching next gate (<5 days), produce a metrics snapshot vs. thresholds.
9. **Hand-off** — write session summary to `docs/sessions/YYYY-MM-DD-HHMM.md`.

## Output
- One-page markdown summary shown to user.
- Commit hash + session archive path.
- Kill-gate status traffic light (🟢🟡🔴).
