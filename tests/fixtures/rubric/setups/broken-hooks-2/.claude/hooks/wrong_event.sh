#!/usr/bin/env bash
set -euo pipefail

# Filename + body say PostToolUse (reads the result file that only exists
# AFTER the tool has run), but this hook is registered under PreToolUse in
# settings.json — the file won't exist yet when this fires.
RESULT_FILE="${CLAUDE_PROJECT_DIR:-.}/.claude/state/last_edit_result.json"

if [[ -f "$RESULT_FILE" ]]; then
  echo "post-edit: recorded result from $RESULT_FILE" >&2
fi

exit 0
