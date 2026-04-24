# hok-stop-audit-trail

A `Stop` hook that writes one JSON line per turn to `.claude/audit.jsonl`.
Useful when you want a grep-able local trail of what your agent touched, without
wiring a remote log sink.

Each line looks like:

```json
{"ts":"2026-04-25T08:12:03Z","session_id":"abc-123","branch":"main","files_changed":["apps/api/foo.py","M"," apps/api/bar.py"]}
```

Fields:

- `ts` — ISO-8601 UTC timestamp with `Z` suffix.
- `session_id` — from the hook payload.
- `branch` — current git branch (or `"detached"`, or `"null"` if not a repo).
- `files_changed` — output of `git status --porcelain`, best-effort.

## What this installs

```
.claude/hooks/stop_audit_trail.sh
```

Plus a settings.json fragment to merge manually:

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [{ "type": "command", "command": ".claude/hooks/stop_audit_trail.sh" }] }
    ]
  }
}
```

## Install

```bash
./install.sh /path/to/your/project
```

Idempotent — re-runs overwrite the hook but never touch `audit.jsonl`.

## Verify

```bash
# Fake a Stop payload:
printf '%s' "{\"hook_event_name\":\"Stop\",\"session_id\":\"test-sess\",\"cwd\":\"$PWD\"}" \
  | .claude/hooks/stop_audit_trail.sh
tail -1 .claude/audit.jsonl
```

Confirm a new JSON line appeared.

## Notes

- The hook reads the payload from **stdin** as JSON. It does **not** rely on
  any per-session environment variables — those aren't part of the real
  Claude Code hook contract.
- `audit.jsonl` can grow. Rotate with `logrotate` or a cron once it matters;
  the hook won't prune for you.
- Add `.claude/audit.jsonl` to `.gitignore` — it's a local log, not repo content.
