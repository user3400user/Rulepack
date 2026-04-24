# hok-timeout-wrapper

A reusable wrapper (`_timeout_wrapper.sh`) that enforces a hard timeout and
a PID-based lockfile around any Claude Code hook command. Users point their
settings.json hook at the wrapper and pass the real hook as the first
argument.

Addresses:

- **HOK-02** — hook blocks longer than 5s without a timeout. Wrapped hooks
  are killed by coreutils `timeout` after `RULEPACK_HOOK_TIMEOUT` seconds
  (default 5).
- **HOK-03** — hook is not idempotent. The wrapper holds a PID-based
  lockfile at `${TMPDIR:-/tmp}/rulepack-hook-<hash>.lock`; a second
  concurrent invocation of the same hook exits 0 (no-op) rather than
  running twice.

## What this installs

```
.claude/hooks/_timeout_wrapper.sh         (the wrapper)
.claude/hooks/example_wrapped_hook.sh     (toy example; only if missing)
```

## Install

```bash
./install.sh /path/to/your/project
```

Re-runs overwrite the wrapper; the example is seeded only on first install.

## Wiring it up

Change your settings.json hook command to invoke the wrapper with the real
hook as argv[1]. The Claude Code hook `command` field is a shell string,
so arguments work without any special handling:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/_timeout_wrapper.sh \"$CLAUDE_PROJECT_DIR\"/.claude/hooks/your_real_hook.sh"
          }
        ]
      }
    ]
  }
}
```

Any hook event — PreToolUse, PostToolUse, UserPromptSubmit, Stop,
SessionStart, PreCompact, etc. — can be wrapped the same way; only the
event name in the key changes.

## Configuration

Override the 5s default via env var (set in settings.json's top-level
`env` block, or in the hook handler's own `env`):

```json
{
  "env": {
    "RULEPACK_HOOK_TIMEOUT": "10"
  }
}
```

Valid range: any positive integer (seconds).

## Exit-code semantics

The wrapper preserves the wrapped script's exit code for every "normal"
termination, so Claude Code's per-event exit-2 contract still applies
unchanged. Per the `Exit code 2 behavior per event` table at
`/docs/en/hooks`, exit 2 blocks on `PreToolUse`, `UserPromptSubmit`,
`Stop`, `SubagentStop`, `PreCompact`, `Elicitation`, `ElicitationResult`,
`PostToolBatch`, `TeammateIdle`, `TaskCreated`, `TaskCompleted`,
`ConfigChange`, and `WorktreeCreate`. Observer-only events (`PostToolUse`,
`Notification`, `SessionStart`, `SessionEnd`, `CwdChanged`, `FileChanged`,
`PostCompact`, `SubagentStart`, and the various `*Failure` / `*Denied`
variants) merely surface stderr — exit 2 is not treated as a block.

| Wrapped script exit | Wrapper exit | Effect (event-dependent) |
|---|---|---|
| 0 | 0 | Action proceeds |
| 2 | 2 | Blocks on the ~15 events the docs list as honoring exit 2; on observer-only events the stderr is simply shown |
| 1, 3+ | same | Non-blocking error; first stderr line shown in transcript |
| killed by timeout | 1 | Demoted from 124/137 so it's not mistaken for a block |

Demoting timeout exits to 1 is intentional: a hook that ran too long was
either slow or broken, neither of which should silently block the user.

## Verify

Happy path — wrap the example hook and run it by hand:

```bash
printf '%s' '{"hook_event_name":"SessionStart","cwd":"'$PWD'","source":"startup"}' \
  | ./.claude/hooks/_timeout_wrapper.sh ./.claude/hooks/example_wrapped_hook.sh
echo "exit=$?"   # expect 0
```

Timeout path — force a 1s wrapped hook with a 1s timeout:

```bash
cat > /tmp/slow_hook.sh <<'EOF'
#!/usr/bin/env bash
cat >/dev/null
sleep 5
exit 0
EOF
chmod +x /tmp/slow_hook.sh
printf '%s' '{"hook_event_name":"SessionStart","cwd":"'$PWD'"}' \
  | RULEPACK_HOOK_TIMEOUT=1 ./.claude/hooks/_timeout_wrapper.sh /tmp/slow_hook.sh
echo "exit=$?"   # expect 1 (timed out after 1s; demoted from 124)
rm /tmp/slow_hook.sh
```

Lockfile path — run the wrapper twice concurrently:

```bash
cat > /tmp/blocking_hook.sh <<'EOF'
#!/usr/bin/env bash
cat >/dev/null
sleep 2
exit 0
EOF
chmod +x /tmp/blocking_hook.sh
(printf '%s' '{"hook_event_name":"SessionStart","cwd":"'$PWD'"}' \
  | ./.claude/hooks/_timeout_wrapper.sh /tmp/blocking_hook.sh) &
sleep 0.2
printf '%s' '{"hook_event_name":"SessionStart","cwd":"'$PWD'"}' \
  | ./.claude/hooks/_timeout_wrapper.sh /tmp/blocking_hook.sh
echo "second invocation exit=$?"   # expect 0 (skipped; pid still alive)
wait
rm /tmp/blocking_hook.sh
```

## When NOT to use

- Your hook is already instrumented with its own timeout/lockfile and you
  trust that code more than a generic wrapper. This is a belt-and-braces
  layer, not a replacement.
- You deliberately want two concurrent invocations of the same hook (e.g.
  a fan-out). The lockfile will suppress the second one.
- Your platform doesn't ship coreutils `timeout`. The wrapper hard-depends
  on it. On macOS, `brew install coreutils` gives you `gtimeout`; either
  symlink `timeout` -> `gtimeout`, or edit the wrapper's `timeout` call.

## Notes

- The wrapper doesn't read or modify the payload — it just tees stdin to
  the wrapped script and forwards exit code.
- Lockfile hash is keyed on the absolute path of the wrapped hook. Two
  different hooks never block each other; two concurrent invocations of
  the *same* hook do.
- A hook that exits 2 is still blocking. The wrapper doesn't alter that —
  it only de-escalates timeouts.
