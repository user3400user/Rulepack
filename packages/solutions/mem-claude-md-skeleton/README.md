# mem-claude-md-skeleton

An opinionated starter for a project's memory layer:

- A `CLAUDE.md` template with the five blocks every project needs and none of
  the filler ones most templates ship.
- A `.claude/rules/memory-discipline.md` rule file that enforces the 30-entry
  cap on Learned Mistakes.
- A `Stop` / `SessionEnd` hook that counts Learned Mistakes at end of session
  and warns on stderr when the cap is exceeded. Does not block.

## Why 30?

Beyond ~30 entries, the log stops being loaded-and-remembered and becomes
scroll-past noise. Forcing pruning at 30 keeps the memory useful.

## What this installs

```
CLAUDE.md                                          (only if missing)
.claude/rules/memory-discipline.md
.claude/hooks/session_end_check_learned_mistakes.sh
```

The installer refuses to overwrite an existing `CLAUDE.md` — it's yours, we
won't step on it. The rule file and hook are always overwritten.

You still need to wire the hook into settings.json. Merge this into
`.claude/settings.json`:

```json
{
  "hooks": {
    "Stop": [
      { "hooks": [{ "type": "command", "command": ".claude/hooks/session_end_check_learned_mistakes.sh" }] }
    ]
  }
}
```

## Install

```bash
./install.sh /path/to/your/project
```

## Verify

```bash
# Fake a payload with cwd set to the project:
printf '%s' "{\"hook_event_name\":\"Stop\",\"cwd\":\"$PWD\"}" \
  | .claude/hooks/session_end_check_learned_mistakes.sh
echo "exit=$?"   # expect exit=0, no warning if under cap
```

Add 31 placeholder entries to `CLAUDE.md` and re-run to see the warning fire.

## Notes

- The hook reads the session payload from **stdin** as JSON. It does **not**
  use any `CLAUDE_*` env vars — those aren't part of the real hook contract.
- `awk` + `jq` only. No node, no python.
