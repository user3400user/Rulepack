#!/usr/bin/env bash
# pre_tool_use_bash_guard.sh
# PreToolUse(Bash) hook. Blocks destructive commands before they run.
# Contract: receives a JSON payload on stdin (Claude Code real hook contract).
# Exit 0  -> allow the tool call.
# Exit 2  -> block the tool call and surface the stderr message to the agent.
# Any other non-zero -> block with a generic error.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
tool_name=$(jq -r '.tool_name // ""' <<<"$input")

# Only act on Bash PreToolUse events. Matcher in settings.json should already narrow,
# but we defend in depth in case the hook is re-wired.
if [[ "$event" != "PreToolUse" || "$tool_name" != "Bash" ]]; then
  exit 0
fi

command=$(jq -r '.tool_input.command // ""' <<<"$input")

if [[ -z "$command" ]]; then
  exit 0
fi

reason=""

# 1) `rm -rf` with a variable path (anything that isn't a literal absolute path we trust).
# We block all `rm -rf` unless the path is a fixed, absolute directory inside the cwd.
if [[ "$command" =~ (^|[^a-zA-Z0-9_])rm[[:space:]]+(-[rRfF]+[[:space:]]+|-[rRfF]+$) ]]; then
  # If the arg is a variable ($VAR, ${VAR}, `...`, $(...)) block.
  if [[ "$command" =~ rm[[:space:]]+-[rRfF]+[[:space:]]+(\$|\`|\~) ]]; then
    reason="Blocked: 'rm -rf' with variable/expanded path. Use a literal absolute path."
  fi
  # Root or home wipe attempts
  if [[ "$command" =~ rm[[:space:]]+-[rRfF]+[[:space:]]+(/|/\*|\~|\~/|\$HOME) ]]; then
    reason="Blocked: 'rm -rf' targeting root/home. Refuse destructive wipe."
  fi
fi

# 2) curl|sh or curl|bash (remote code execution pattern)
if [[ "$command" =~ (curl|wget)[[:space:]].*\|[[:space:]]*(ba)?sh([[:space:]]|$) ]]; then
  reason="Blocked: piping network fetch into a shell. Save to a file and inspect first."
fi

# 3) sudo (any usage)
if [[ "$command" =~ (^|[^a-zA-Z0-9_])sudo([[:space:]]|$) ]]; then
  reason="Blocked: 'sudo' is not allowed from agent tool calls. Run it yourself if needed."
fi

# 4) chmod 777
if [[ "$command" =~ chmod[[:space:]]+(-[a-zA-Z]+[[:space:]]+)?7{3}([[:space:]]|$) ]]; then
  reason="Blocked: 'chmod 777' grants world-write. Use 0644/0755 or narrower."
fi

if [[ -n "$reason" ]]; then
  echo "[pre_tool_use_bash_guard] $reason" >&2
  exit 2
fi

exit 0
