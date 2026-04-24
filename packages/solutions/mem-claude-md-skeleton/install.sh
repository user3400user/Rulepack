#!/usr/bin/env bash
# install.sh for mem-claude-md-skeleton v1.0.0
# Idempotent: safe to re-run. Never overwrites an existing CLAUDE.md.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/rules" "$target/.claude/hooks"

if [[ -f "$target/CLAUDE.md" ]]; then
  echo "[mem-claude-md-skeleton] CLAUDE.md already present — left untouched."
else
  cp "$HERE/files/CLAUDE.md" "$target/CLAUDE.md"
  echo "[mem-claude-md-skeleton] CLAUDE.md created at $target/CLAUDE.md"
fi

cp -f "$HERE/files/.claude/rules/memory-discipline.md" \
      "$target/.claude/rules/memory-discipline.md"

cp -f "$HERE/files/.claude/hooks/session_end_check_learned_mistakes.sh" \
      "$target/.claude/hooks/session_end_check_learned_mistakes.sh"
chmod +x "$target/.claude/hooks/session_end_check_learned_mistakes.sh"

echo "[mem-claude-md-skeleton] installed rule + SessionEnd hook"
echo "[mem-claude-md-skeleton] next: merge the Stop hook block from README.md into $target/.claude/settings.json"
