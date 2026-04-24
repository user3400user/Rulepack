#!/usr/bin/env bash
# install.sh for rul-rule-examples-lint v1.0.0
# Idempotent: safe to re-run. Preserves a user-customized example rule.
set -euo pipefail

target="${1:-.}"
HERE="$(cd "$(dirname "$0")" && pwd)"

mkdir -p "$target/.claude/scripts" "$target/.claude/rules"

cp -f "$HERE/files/.claude/scripts/lint_rule_examples.sh" \
      "$target/.claude/scripts/lint_rule_examples.sh"
chmod +x "$target/.claude/scripts/lint_rule_examples.sh"

if [[ -f "$target/.claude/rules/example-well-exampled-rule.md" ]]; then
  echo "[rul-rule-examples-lint] .claude/rules/example-well-exampled-rule.md already present — left untouched."
else
  cp "$HERE/files/.claude/rules/example-well-exampled-rule.md" \
     "$target/.claude/rules/example-well-exampled-rule.md"
  echo "[rul-rule-examples-lint] seeded $target/.claude/rules/example-well-exampled-rule.md"
fi

echo "[rul-rule-examples-lint] installed linter at $target/.claude/scripts/lint_rule_examples.sh"
echo "[rul-rule-examples-lint] run: $target/.claude/scripts/lint_rule_examples.sh  (exits 1 on violations)"
