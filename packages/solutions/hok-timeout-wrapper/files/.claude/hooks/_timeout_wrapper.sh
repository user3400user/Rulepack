#!/usr/bin/env bash
# _timeout_wrapper.sh
# Wraps a Claude Code hook with a hard timeout (coreutils `timeout`) and a
# PID-based lockfile so concurrent session-starts / tool-uses don't race the
# same hook. Users point their settings.json hook command at this wrapper and
# pass the real hook script as argv[1]:
#
#   {
#     "type": "command",
#     "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/_timeout_wrapper.sh \"$CLAUDE_PROJECT_DIR\"/.claude/hooks/your_real_hook.sh"
#   }
#
# Contract:
#   - stdin: the hook payload JSON from Claude Code.
#   - argv[1]: path to the real hook script (required).
#   - argv[2..]: forwarded to the wrapped script.
#   - env RULEPACK_HOOK_TIMEOUT: hard timeout in seconds (default 5).
#   - lockfile: ${TMPDIR:-/tmp}/rulepack-hook-<sha>.lock, keyed on argv[1].
#
# Behaviour:
#   - If another instance holds the lockfile AND its PID is alive, this
#     invocation exits 0 (no-op). PostToolUse / SessionStart are surfaced as
#     "already handled"; we prefer that over blocking the session on a
#     transient race.
#   - If `timeout` fires, the wrapped script is killed. Exit code 124 from
#     `timeout` is remapped to 1 so Claude Code never mistakes a hung hook
#     for an intentional exit-2. (Per /docs/en/hooks 'Exit code 2 behavior
#     per event' table, exit 2 blocks on PreToolUse, UserPromptSubmit,
#     Stop, SubagentStop, PreCompact, Elicitation, PostToolBatch, and
#     several teammate/task/config events; it's ignored on observer-only
#     events like PostToolUse, SessionStart, Notification, etc.)
#   - Otherwise, exits with the wrapped script's own exit code so its
#     event-specific exit-code semantics pass through unchanged.

set -euo pipefail

if (( $# < 1 )); then
  echo "[timeout-wrapper] usage: $0 /path/to/real_hook.sh [args...]" >&2
  exit 1
fi

real_hook="$1"
shift

if [[ ! -x "$real_hook" ]]; then
  echo "[timeout-wrapper] not executable: $real_hook" >&2
  exit 1
fi

timeout_secs="${RULEPACK_HOOK_TIMEOUT:-5}"
# Validate as positive integer.
if ! [[ "$timeout_secs" =~ ^[1-9][0-9]*$ ]]; then
  echo "[timeout-wrapper] RULEPACK_HOOK_TIMEOUT must be a positive integer (seconds); got '$timeout_secs'" >&2
  exit 1
fi

# Lockfile keyed on the absolute hook path so two different hooks don't block
# each other — but two concurrent invocations of the SAME hook do.
hook_abs=$(cd "$(dirname "$real_hook")" && printf '%s/%s' "$(pwd)" "$(basename "$real_hook")")
hash=$(printf '%s' "$hook_abs" | cksum | awk '{print $1}')
lockfile="${TMPDIR:-/tmp}/rulepack-hook-${hash}.lock"

# If the lockfile exists and holds a live PID, short-circuit.
if [[ -f "$lockfile" ]]; then
  other_pid=$(cat "$lockfile" 2>/dev/null || echo "")
  if [[ -n "$other_pid" ]] && kill -0 "$other_pid" 2>/dev/null; then
    echo "[timeout-wrapper] hook already running under pid $other_pid; skipping to avoid race." >&2
    exit 0
  fi
  # Stale lockfile; remove and continue.
  rm -f "$lockfile"
fi

# Write our PID to the lockfile. `set -C` (noclobber) would be stricter but
# a race between two wrappers is acceptable — worst case, the later one
# replaces the earlier one and both run; Claude Code retries the bad one.
echo "$$" > "$lockfile"
trap 'rm -f "$lockfile"' EXIT

# Forward stdin (the hook JSON payload) to the wrapped script through
# `timeout`. Exit codes we can see:
#   124        -> wrapped command killed for exceeding the deadline
#                 (timeout without --preserve-status).
#   137 / 143  -> wrapped command killed by SIGKILL / SIGTERM
#                 (128 + 9, 128 + 15). With --preserve-status these
#                 are what `timeout` itself re-raises as.
# Everything else is the wrapped command's own exit code.
rc=0
timeout --preserve-status "${timeout_secs}s" "$real_hook" "$@" || rc=$?

case "$rc" in
  0)
    exit 0
    ;;
  124|137|143)
    echo "[timeout-wrapper] $real_hook exceeded ${timeout_secs}s; killed." >&2
    # Demote to 1 so Claude Code doesn't treat this as an intentional
    # exit-2 block.
    exit 1
    ;;
  *)
    # Preserve the wrapped script's exit code (including 2 for blocking).
    exit "$rc"
    ;;
esac
