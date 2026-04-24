#!/usr/bin/env bash
# install.sh for hok-stop-audit-trail v1.0.0
# Idempotent: safe to re-run.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/hooks"

cp -f "$HERE/files/.claude/hooks/stop_audit_trail.sh" \
      "$target/.claude/hooks/stop_audit_trail.sh"
chmod +x "$target/.claude/hooks/stop_audit_trail.sh"

echo "[hok-stop-audit-trail] installed hook at $target/.claude/hooks/stop_audit_trail.sh"
echo "[hok-stop-audit-trail] next: merge the Stop hook block from README.md into $target/.claude/settings.json"
echo "[hok-stop-audit-trail] reminder: add .claude/audit.jsonl to your .gitignore"
