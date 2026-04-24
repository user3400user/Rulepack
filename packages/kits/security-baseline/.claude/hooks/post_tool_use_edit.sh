#!/usr/bin/env bash
# Rulepack Security Baseline — post-edit secret scanner.
# Runs after every Edit/Write. Scans the diff for newly-introduced secrets.
#
# Emits a warning to stderr but does not block — false positives would be worse than leaks
# at this layer (the pre-commit scan is the real gate).

set -euo pipefail

INPUT=$(cat)

FILE=$(printf '%s' "$INPUT" | python3 -c 'import json, sys; d=json.load(sys.stdin); print(d.get("tool_input", {}).get("file_path", ""))' 2>/dev/null || echo '')

if [[ -z "$FILE" || ! -f "$FILE" ]]; then
  exit 0
fi

# Only scan source/config files.
case "$FILE" in
  *.ts|*.tsx|*.js|*.jsx|*.py|*.rb|*.go|*.rs|*.java|*.json|*.yaml|*.yml|*.env*|*.sh|*.md)
    ;;
  *)
    exit 0
    ;;
esac

# Secret regex patterns. Conservative — high-precision over high-recall.
PATTERNS=(
  'sk-ant-[A-Za-z0-9_-]{20,}'
  'sk-[A-Za-z0-9]{40,}'
  'ghp_[A-Za-z0-9]{36}'
  'github_pat_[A-Za-z0-9_]{50,}'
  'AKIA[0-9A-Z]{16}'
  'xoxb-[0-9]{10,}-[A-Za-z0-9]{24,}'
  'eyJ[A-Za-z0-9_.-]{40,}'
)

MATCHED=""
for p in "${PATTERNS[@]}"; do
  if grep -En "$p" "$FILE" >/dev/null 2>&1; then
    MATCHED=$(grep -En "$p" "$FILE" | head -5)
    cat >&2 <<EOF

  ⚠ Possible secret detected in $FILE:

$MATCHED

  If this is a real secret, rotate it now and remove from the file.
  If it's a placeholder or fixture, add an inline comment:
    // rulepack-secret-scan:ignore — placeholder

EOF
    break
  fi
done

exit 0
