---
name: rollback-safe
description: Undo the last Claude-made change safely, with a dry-run first
---

# /rollback-safe

Revert the most recent changes Claude made in this session, without losing user-made edits.

## Steps

1. **Identify Claude's change set.** Get the latest session's edits:
   - From `~/.claude/logs/sessions/` if available
   - Else: `git diff HEAD` for any changes since the session started

2. **Filter out user-made edits.** Anything that was in the diff before the session started
   (check session_start snapshot) stays. Only Claude's additions/modifications are rolled back.

3. **Show the dry-run plan.** List each file with planned action:
   - `M src/foo.ts  — revert edit by Claude`
   - `A src/bar.ts  — delete (created by Claude)`

4. **Confirm with user.** "Run rollback? [y/N]"

5. **Execute.** Use `git checkout -- <file>` for modifications, `rm` for additions. Never
   touch files the user edited manually during the session.

6. **Commit the rollback.** Create a new commit with message
   `chore: rollback session <id>` — don't rewrite history.

## Safety

- **Never** `git reset --hard`. Always use `git checkout` on specific files.
- **Never** delete unstaged work without confirmation.
- If the rollback would discard uncommitted user work, stop and tell the user what's blocked.

## Output

```
Rollback dry run:

  M apps/web/src/app/page.tsx
  A apps/web/src/components/new-feature.tsx

Run rollback? [y/N]
```
