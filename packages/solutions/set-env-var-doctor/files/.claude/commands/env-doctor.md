---
description: Scan .claude/settings.json for unresolved ${VAR} references (env + hooks.*.env)
---

Run the env-var doctor and summarize its output for the user.

## Steps

1. Run `bash .claude/hooks/check_env_refs.sh < /dev/null` from the project
   root. (The `< /dev/null` makes the script fall back to `cwd="."` when it's
   not being invoked as a real SessionStart hook.)
2. Capture stdout + stderr.
3. Reply with:
   - A one-line status: OK (all resolved), WARN (some unresolved), or ERROR
     (settings.json missing or malformed).
   - The list of unresolved variables, if any.
   - For each unresolved variable, a one-line suggestion: "export in shell",
     "add to `.env`", or "remove from settings.json if unused".
4. If `.env.example` exists and references one of the unresolved vars, point
   the user at the template line that documents it.

## Notes

- The doctor reads repo-root `.env` in addition to the live shell — a
  variable defined there counts as resolved even if the current shell
  hasn't sourced it yet.
- By default the script exits 0 even when vars are missing (warn-only). If
  you want a failed resolution to block SessionStart, set
  `RULEPACK_ENV_DOCTOR_STRICT=1` in the environment; then the hook exits 2.
- Only `${VAR}` and `$VAR` forms inside string values of the top-level `env`
  block and `hooks.*.env` blocks are scanned. Interpolations in `command`
  strings are evaluated by the shell at hook time — not our concern here.
