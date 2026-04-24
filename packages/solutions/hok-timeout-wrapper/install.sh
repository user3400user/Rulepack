#!/usr/bin/env bash
# install.sh for hok-timeout-wrapper v1.0.0
# Idempotent: safe to re-run.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/hooks"

cp -f "$HERE/files/.claude/hooks/_timeout_wrapper.sh" \
      "$target/.claude/hooks/_timeout_wrapper.sh"
chmod +x "$target/.claude/hooks/_timeout_wrapper.sh"

if [[ -f "$target/.claude/hooks/example_wrapped_hook.sh" ]]; then
  echo "[hok-timeout-wrapper] .claude/hooks/example_wrapped_hook.sh already present — left untouched."
else
  cp "$HERE/files/.claude/hooks/example_wrapped_hook.sh" \
     "$target/.claude/hooks/example_wrapped_hook.sh"
  chmod +x "$target/.claude/hooks/example_wrapped_hook.sh"
  echo "[hok-timeout-wrapper] seeded $target/.claude/hooks/example_wrapped_hook.sh"
fi

echo "[hok-timeout-wrapper] installed wrapper at $target/.claude/hooks/_timeout_wrapper.sh"
echo "[hok-timeout-wrapper] next: point your hook commands at the wrapper — see README.md for the exact settings.json snippet."
