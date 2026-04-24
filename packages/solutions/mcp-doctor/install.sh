#!/usr/bin/env bash
# install.sh for mcp-doctor v1.0.0
# Idempotent: safe to re-run.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/commands" "$target/.claude/scripts"

cp -f "$HERE/files/.claude/commands/mcp-doctor.md" \
      "$target/.claude/commands/mcp-doctor.md"

cp -f "$HERE/files/.claude/scripts/mcp_doctor.sh" \
      "$target/.claude/scripts/mcp_doctor.sh"
chmod +x "$target/.claude/scripts/mcp_doctor.sh"

echo "[mcp-doctor] installed slash command /mcp-doctor and script .claude/scripts/mcp_doctor.sh"
