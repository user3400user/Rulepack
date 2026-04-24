#!/usr/bin/env bash
# install.sh for set-env-var-doctor v1.0.0
# Idempotent: safe to re-run. Preserves a user-customized .env.example.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/hooks" "$target/.claude/commands"

cp -f "$HERE/files/.claude/hooks/check_env_refs.sh" \
      "$target/.claude/hooks/check_env_refs.sh"
chmod +x "$target/.claude/hooks/check_env_refs.sh"

cp -f "$HERE/files/.claude/commands/env-doctor.md" \
      "$target/.claude/commands/env-doctor.md"

if [[ -f "$target/.env.example" ]]; then
  echo "[set-env-var-doctor] .env.example already present — left untouched."
else
  cp "$HERE/files/.env.example" "$target/.env.example"
  echo "[set-env-var-doctor] seeded .env.example"
fi

echo "[set-env-var-doctor] installed hook at $target/.claude/hooks/check_env_refs.sh"
echo "[set-env-var-doctor] installed slash command /env-doctor"
echo "[set-env-var-doctor] reminder: add .env to your .gitignore if you haven't already"
