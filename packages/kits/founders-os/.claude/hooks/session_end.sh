#!/usr/bin/env bash
# Founder's OS — session end hook.
# Appends a timestamped session entry to today's journal.

set -euo pipefail

TODAY=$(date +%Y-%m-%d)
TIME=$(date +%H:%M)
YEAR=$(date +%Y)
MONTH=$(date +%m-%B)

VAULT="${RULEPACK_VAULT:-$HOME/vault}"
JOURNAL="$VAULT/01-Daily/$YEAR/$MONTH/$TODAY.md"

# Make sure journal exists
mkdir -p "$(dirname "$JOURNAL")"
if [[ ! -f "$JOURNAL" ]]; then
  cat > "$JOURNAL" <<EOF
---
type: daily
status: active
date: $TODAY
tags: [daily]
---

# $TODAY

## Top 3 intentions

## Notes

## Decisions

## Blockers

## End-of-day reflection

EOF
fi

# Append a session entry
cat >> "$JOURNAL" <<EOF

### $TIME — Session
$(if [[ -n "${CLAUDE_SESSION_SUMMARY:-}" ]]; then echo "$CLAUDE_SESSION_SUMMARY"; else echo "(no session summary available)"; fi)
EOF

echo "📓 Logged session to $JOURNAL"

exit 0
