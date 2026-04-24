# set-settings-validator

A `SessionStart` hook that validates `.claude/settings.json` before Claude Code
uses it. Catches the two most common settings.json footguns:

1. **Malformed JSON** — one trailing comma and Claude Code falls back to
   defaults without telling you.
2. **Unknown top-level keys** — typos like `"permisions"` or `"hook"` are
   silently ignored by Claude Code, so the config you *think* is active isn't.

The allowlist is sourced from the official docs page
(<https://code.claude.com/docs/en/settings>, "Available settings" table).

## What this installs

```
.claude/hooks/validate_settings.sh
.claude/settings.example.json        (only if missing — a minimal skeleton)
```

Plus a settings.json fragment you need to merge manually:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          { "type": "command", "command": ".claude/hooks/validate_settings.sh" }
        ]
      }
    ]
  }
}
```

## Install

```bash
./install.sh /path/to/your/project
```

Idempotent — re-runs overwrite the hook script. The example settings file is
only seeded on first install; your edits stay.

## Verify

Block path — unknown key:

```bash
printf '%s' '{"hook_event_name":"SessionStart","cwd":"'$PWD'"}' \
  | .claude/hooks/validate_settings.sh
echo "exit=$?"   # expect 0 if your settings.json is clean
```

Force a failure: add `"nope": true` to `.claude/settings.json`, then re-run the
command above. Expect `exit=2` and a stderr line naming the bad key.

Malformed JSON:

```bash
echo '{ "permissions": { "allow": [] }, }' > /tmp/bad-settings.json
# (then point the hook at it for a manual test)
```

## Notes

- The hook reads the payload from **stdin** as JSON. It does **not** rely on
  any per-session environment variables — those aren't part of the real
  Claude Code hook contract.
- The allowlist covers all top-level keys documented on the public settings
  page at the time this solution was authored. If Anthropic adds a new key,
  update the `known_keys` array in `validate_settings.sh` and bump the version.
- `mcpServers` is **not** a valid top-level key in `.claude/settings.json` —
  it lives in the separate `.mcp.json` file at the repo root. Don't confuse
  the two; the hook will block a `mcpServers` key in settings.json for that
  reason. See the `mcp-doctor` solution for MCP-side validation.
- Exit 2 blocks the session. If that's too aggressive for your workflow,
  change the final `exit 2` lines to `exit 0` and keep the stderr warning —
  you'll get the diagnostic without the gate.
