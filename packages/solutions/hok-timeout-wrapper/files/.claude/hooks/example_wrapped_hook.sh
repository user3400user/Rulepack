#!/usr/bin/env bash
# example_wrapped_hook.sh
# Toy hook showing how to write something the _timeout_wrapper.sh can wrap.
# Real hooks do real work; this one just reads the payload, logs one line,
# and exits 0.

set -euo pipefail

input=$(cat)
event=$(jq -r '.hook_event_name // "unknown"' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

echo "[example-wrapped-hook] event=$event cwd=$cwd" >&2

# Simulate some work. The wrapper's default RULEPACK_HOOK_TIMEOUT=5 will
# comfortably cover a 0.1s sleep; bump it to 10 if you know a specific hook
# needs longer.
sleep 0.1

exit 0
