#!/usr/bin/env bash
# install.sh for sec-pretool-bash-guard v1.0.0
# Idempotent: safe to re-run.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/hooks"

cp -f "$HERE/files/.claude/hooks/pre_tool_use_bash_guard.sh" \
      "$target/.claude/hooks/pre_tool_use_bash_guard.sh"
chmod +x "$target/.claude/hooks/pre_tool_use_bash_guard.sh"

echo "[sec-pretool-bash-guard] installed hook at $target/.claude/hooks/pre_tool_use_bash_guard.sh"
echo "[sec-pretool-bash-guard] next: merge the PreToolUse matcher block from README.md into $target/.claude/settings.json"
