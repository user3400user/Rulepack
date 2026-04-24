#!/usr/bin/env bash
# install.sh for set-settings-validator v1.0.0
# Idempotent: safe to re-run. Preserves a user-customized settings.example.json.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/hooks"

cp -f "$HERE/files/.claude/hooks/validate_settings.sh" \
      "$target/.claude/hooks/validate_settings.sh"
chmod +x "$target/.claude/hooks/validate_settings.sh"

if [[ -f "$target/.claude/settings.example.json" ]]; then
  echo "[set-settings-validator] .claude/settings.example.json already present — left untouched."
else
  cp "$HERE/files/.claude/settings.example.json" \
     "$target/.claude/settings.example.json"
  echo "[set-settings-validator] seeded .claude/settings.example.json"
fi

echo "[set-settings-validator] installed hook at $target/.claude/hooks/validate_settings.sh"
echo "[set-settings-validator] next: wire the SessionStart hook into $target/.claude/settings.json (see README.md)"
