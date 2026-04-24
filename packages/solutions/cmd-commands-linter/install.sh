#!/usr/bin/env bash
# install.sh for cmd-commands-linter v1.0.0
# Idempotent: safe to re-run. Preserves a user-customized good-example.md.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/scripts" "$target/.claude/commands"

cp -f "$HERE/files/.claude/scripts/lint_commands.sh" \
      "$target/.claude/scripts/lint_commands.sh"
chmod +x "$target/.claude/scripts/lint_commands.sh"

if [[ -f "$target/.claude/commands/good-example.md" ]]; then
  echo "[cmd-commands-linter] .claude/commands/good-example.md already present — left untouched."
else
  cp "$HERE/files/.claude/commands/good-example.md" \
     "$target/.claude/commands/good-example.md"
  echo "[cmd-commands-linter] seeded $target/.claude/commands/good-example.md"
fi

echo "[cmd-commands-linter] installed linter at $target/.claude/scripts/lint_commands.sh"
echo "[cmd-commands-linter] run: $target/.claude/scripts/lint_commands.sh  (exits 1 on violations)"
