#!/usr/bin/env bash
# install.sh for sec-secret-scan v1.0.0
# Idempotent: safe to re-run.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/hooks" "$target/.claude/scripts"

cp -f "$HERE/files/.claude/hooks/scan_for_secrets.sh" \
      "$target/.claude/hooks/scan_for_secrets.sh"
chmod +x "$target/.claude/hooks/scan_for_secrets.sh"

cp -f "$HERE/files/.claude/scripts/scan_for_secrets.sh" \
      "$target/.claude/scripts/scan_for_secrets.sh"
chmod +x "$target/.claude/scripts/scan_for_secrets.sh"

if [[ -f "$target/.claude/settings.example.json" ]]; then
  echo "[sec-secret-scan] .claude/settings.example.json already present — left untouched."
else
  cp "$HERE/files/.claude/settings.example.json" \
     "$target/.claude/settings.example.json"
  echo "[sec-secret-scan] seeded $target/.claude/settings.example.json"
fi

echo "[sec-secret-scan] installed SessionStart hook at $target/.claude/hooks/scan_for_secrets.sh"
echo "[sec-secret-scan] installed CI script at $target/.claude/scripts/scan_for_secrets.sh"
echo "[sec-secret-scan] next: merge the SessionStart block from $target/.claude/settings.example.json into $target/.claude/settings.json"
