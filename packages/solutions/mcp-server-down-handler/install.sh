#!/usr/bin/env bash
# install.sh for mcp-server-down-handler v1.0.0
# Idempotent: safe to re-run. Preserves a user-customized mcp-fallback.md.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/scripts" "$target/.claude/rules"

cp -f "$HERE/files/.claude/scripts/check_mcp_health.sh" \
      "$target/.claude/scripts/check_mcp_health.sh"
chmod +x "$target/.claude/scripts/check_mcp_health.sh"

if [[ -f "$target/.claude/rules/mcp-fallback.md" ]]; then
  echo "[mcp-server-down-handler] .claude/rules/mcp-fallback.md already present — left untouched."
else
  cp "$HERE/files/.claude/rules/mcp-fallback.md" \
     "$target/.claude/rules/mcp-fallback.md"
  echo "[mcp-server-down-handler] seeded $target/.claude/rules/mcp-fallback.md"
fi

echo "[mcp-server-down-handler] installed health probe at $target/.claude/scripts/check_mcp_health.sh"
echo "[mcp-server-down-handler] run: $target/.claude/scripts/check_mcp_health.sh  (always exits 0 — informational)"
