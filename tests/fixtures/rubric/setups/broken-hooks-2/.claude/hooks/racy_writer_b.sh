#!/usr/bin/env bash
set -euo pipefail

AUDIT="${CLAUDE_PROJECT_DIR:-.}/.claude/audit.log"

# Same target file as racy_writer_a.sh — interleaved appends under load
# produce torn lines. Needs flock or write-tmp-then-rename.
echo "writer-b: $(date -u +%FT%TZ) edit observed" >> "$AUDIT"
