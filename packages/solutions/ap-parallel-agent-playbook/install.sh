#!/usr/bin/env bash
# install.sh for ap-parallel-agent-playbook v1.0.0
# Idempotent: safe to re-run.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/rules" "$target/.claude/commands"

cp -f "$HERE/files/.claude/rules/parallel-agents.md" \
      "$target/.claude/rules/parallel-agents.md"

cp -f "$HERE/files/.claude/commands/parallel.md" \
      "$target/.claude/commands/parallel.md"

echo "[ap-parallel-agent-playbook] installed rule .claude/rules/parallel-agents.md"
echo "[ap-parallel-agent-playbook] installed slash command /parallel"
