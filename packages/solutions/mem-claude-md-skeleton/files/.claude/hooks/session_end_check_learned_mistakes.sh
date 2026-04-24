#!/usr/bin/env bash
# session_end_check_learned_mistakes.sh
# SessionEnd / Stop hook. Counts Learned Mistakes entries and warns if the
# 30-entry cap is exceeded so the user prunes before archiving.
#
# Contract: reads JSON payload from stdin. Non-zero exit is tolerated but
# does not block the session from ending.

set -euo pipefail

input=$(cat)
event=$(jq -r '.hook_event_name // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

# Run on Stop or SessionEnd; skip anything else.
case "$event" in
  Stop|SessionEnd) ;;
  *) exit 0 ;;
esac

claude_md="$cwd/CLAUDE.md"
if [[ ! -f "$claude_md" ]]; then
  exit 0
fi

# Count lines under "## Learned Mistakes" that look like entries: "- [DATE] ..."
count=$(awk '
  /^## Learned Mistakes[[:space:]]*$/ { in_block=1; next }
  in_block && /^## / { in_block=0 }
  in_block && /^- \[[0-9]{4}-[0-9]{2}-[0-9]{2}\]/ { n++ }
  END { print n+0 }
' "$claude_md")

cap=30
if (( count > cap )); then
  echo "[memory-discipline] Learned Mistakes: $count entries (cap $cap). Prune oldest non-critical entries before archiving." >&2
fi

exit 0
