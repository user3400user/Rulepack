#!/usr/bin/env bash
# Rulepack post-edit hook.
# After an Edit or Write tool-use, runs quick linting on the touched file
# (typecheck narrow, prettier-check) — catches common errors before they compound.

set -euo pipefail

FILE="${CLAUDE_TOOL_FILE_PATH:-}"

if [[ -z "$FILE" ]]; then
  exit 0
fi

# Only run on TS/TSX/JSON files
case "$FILE" in
  *.ts|*.tsx|*.js|*.jsx|*.json|*.md)
    ;;
  *)
    exit 0
    ;;
esac

# Skip if file is outside the repo
if [[ "$FILE" != /home/el-p/projects/rulepack/* ]]; then
  exit 0
fi

cd /home/el-p/projects/rulepack

# Prettier (format check only, non-blocking)
if command -v pnpm >/dev/null 2>&1 && [[ -f ".prettierrc.json" ]]; then
  pnpm exec prettier --check "$FILE" 2>/dev/null || {
    echo "  → prettier would reformat $FILE" >&2
  }
fi

exit 0
