#!/usr/bin/env bash
# stop_audit_trail.sh
# Stop hook. Appends one JSONL line per turn to .claude/audit.jsonl.
# Contract: reads the hook payload from stdin as JSON.
# Exits 0 on success. Failures are logged to stderr but do not block Stop.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
if [[ "$event" != "Stop" ]]; then
  exit 0
fi

session_id=$(jq -r '.session_id // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

ts=$(date -u +%Y-%m-%dT%H:%M:%SZ)

# Git branch + files-changed. Both are best-effort — if cwd isn't a git repo,
# emit a line with nulls rather than crashing.
branch="null"
files_json="[]"
if git -C "$cwd" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  branch=$(git -C "$cwd" rev-parse --abbrev-ref HEAD 2>/dev/null || echo "detached")
  # Files changed vs HEAD — staged + unstaged + untracked (short form).
  files_json=$(git -C "$cwd" status --porcelain=v1 2>/dev/null \
    | awk '{ $1=""; sub(/^ +/, ""); print }' \
    | jq -R . | jq -sc .)
fi

log_dir="$cwd/.claude"
mkdir -p "$log_dir"
log_file="$log_dir/audit.jsonl"

jq -cn \
  --arg ts "$ts" \
  --arg session_id "$session_id" \
  --arg branch "$branch" \
  --argjson files "$files_json" \
  '{ts: $ts, session_id: $session_id, branch: $branch, files_changed: $files}' \
  >> "$log_file"

exit 0
