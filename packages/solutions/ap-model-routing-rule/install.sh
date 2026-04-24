#!/usr/bin/env bash
# install.sh for ap-model-routing-rule v1.0.0
# Idempotent: safe to re-run.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/rules" "$target/.claude/commands"

cp -f "$HERE/files/.claude/rules/model-routing.md" \
      "$target/.claude/rules/model-routing.md"

cp -f "$HERE/files/.claude/commands/model-check.md" \
      "$target/.claude/commands/model-check.md"

echo "[ap-model-routing-rule] installed rule .claude/rules/model-routing.md"
echo "[ap-model-routing-rule] installed slash command /model-check"
