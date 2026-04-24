#!/usr/bin/env bash
# install.sh for cmd-decision-log v1.0.0
# Idempotent: safe to re-run. Preserves a user-customized _template.md.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/commands" "$target/docs/decisions"

cp -f "$HERE/files/.claude/commands/decision-log.md" \
      "$target/.claude/commands/decision-log.md"

if [[ -f "$target/docs/decisions/_template.md" ]]; then
  echo "[cmd-decision-log] docs/decisions/_template.md already present — left untouched."
else
  cp "$HERE/files/docs/decisions/_template.md" \
     "$target/docs/decisions/_template.md"
  echo "[cmd-decision-log] seeded docs/decisions/_template.md"
fi

echo "[cmd-decision-log] installed slash command /decision-log"
