#!/usr/bin/env bash
set -euo pipefail

AUDIT="${CLAUDE_PROJECT_DIR:-.}/.claude/audit.log"

# No flock, no atomic rename — two hooks racing on the same file.
echo "writer-a: $(date -u +%FT%TZ) edit observed" >> "$AUDIT"
