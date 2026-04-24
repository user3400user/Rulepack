#!/usr/bin/env bash
# install.sh for rul-rules-style-lint v1.0.0
# Idempotent: safe to re-run. Preserves a user-customized example rule.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/hooks" "$target/.claude/rules"

cp -f "$HERE/files/.claude/hooks/lint_rules.sh" \
      "$target/.claude/hooks/lint_rules.sh"
chmod +x "$target/.claude/hooks/lint_rules.sh"

cp -f "$HERE/files/.claude/rules/_lint.sh" \
      "$target/.claude/rules/_lint.sh"
chmod +x "$target/.claude/rules/_lint.sh"

if [[ -f "$target/.claude/rules/example-good-rule.md" ]]; then
  echo "[rul-rules-style-lint] .claude/rules/example-good-rule.md already present — left untouched."
else
  cp "$HERE/files/.claude/rules/example-good-rule.md" \
     "$target/.claude/rules/example-good-rule.md"
  echo "[rul-rules-style-lint] seeded .claude/rules/example-good-rule.md"
fi

echo "[rul-rules-style-lint] installed PostToolUse hook at $target/.claude/hooks/lint_rules.sh"
echo "[rul-rules-style-lint] installed standalone linter at $target/.claude/rules/_lint.sh"
echo "[rul-rules-style-lint] next: merge the PostToolUse matcher block from README.md into $target/.claude/settings.json"
