#!/usr/bin/env bash
# Founder's OS — session start hook.
# Loads today's journal + open decisions into the session context.

set -euo pipefail

TODAY=$(date +%Y-%m-%d)
YEAR=$(date +%Y)
MONTH=$(date +%m-%B)

VAULT="${RULEPACK_VAULT:-$HOME/vault}"
JOURNAL="$VAULT/01-Daily/$YEAR/$MONTH/$TODAY.md"

if [[ -f "$JOURNAL" ]]; then
  echo "📓 Today's journal: $JOURNAL"
  echo "— Top 3 intentions:"
  awk '/^## Top 3/,/^## /{if(NR>0 && !/^## /)print}' "$JOURNAL" | grep -E '^[0-9]\.' | head -3 || true
fi

# Open decisions (status = proposed)
DECISIONS_DIR=$(find "$VAULT/02-Projects" -type d -name 'Decisions' 2>/dev/null | head -1 || true)
if [[ -n "$DECISIONS_DIR" && -d "$DECISIONS_DIR" ]]; then
  OPEN=$(grep -l 'status: proposed' "$DECISIONS_DIR"/*.md 2>/dev/null || true)
  if [[ -n "$OPEN" ]]; then
    echo ""
    echo "🤔 Open decisions:"
    echo "$OPEN" | xargs -I {} basename {}
  fi
fi

exit 0
