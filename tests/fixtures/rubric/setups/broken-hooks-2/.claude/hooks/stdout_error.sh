#!/usr/bin/env bash
set -euo pipefail

LOG_DIR="${CLAUDE_PROJECT_DIR:-.}/.claude/state"

if [[ ! -d "$LOG_DIR" ]]; then
  # Emits ERROR text on stdout instead of stderr — downstream pipes
  # consuming this hook's output will treat the error as a normal message.
  echo "ERROR: state dir missing at $LOG_DIR"
  echo "FATAL: cannot continue without $LOG_DIR"
  exit 1
fi

exit 0
