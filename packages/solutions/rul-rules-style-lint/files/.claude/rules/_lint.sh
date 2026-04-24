#!/usr/bin/env bash
# _lint.sh
# Standalone linter for .claude/rules/*.md — can be run from CI or manually.
# Same checks as the PostToolUse(Edit) hook (files/.claude/hooks/lint_rules.sh):
#   RUL-01: max 300 lines per file.
#   RUL-05: no weak-language markers (should, try to, maybe, if possible).
#
# Usage:
#   ./.claude/rules/_lint.sh
#   ./.claude/rules/_lint.sh path/to/rule.md [more.md ...]
#
# Exits 1 if any violation is found, 0 if clean. Use this in CI to enforce.

set -euo pipefail

cwd=$(pwd)
targets=()

if (( $# > 0 )); then
  targets=("$@")
else
  # Find all rule markdown files under the current dir.
  while IFS= read -r -d '' f; do
    targets+=("$f")
  done < <(find "$cwd/.claude/rules" -maxdepth 2 -type f -name '*.md' -print0 2>/dev/null)
fi

if (( ${#targets[@]} == 0 )); then
  echo "[lint-rules] no .claude/rules/*.md files found under $cwd" >&2
  exit 0
fi

weak_patterns=(
  '\bshould\b'
  '\btry to\b'
  '\bmaybe\b'
  '\bif possible\b'
)
pattern=$(IFS='|'; echo "${weak_patterns[*]}")

total_violations=0
for target in "${targets[@]}"; do
  if [[ ! -f "$target" ]]; then
    echo "[lint-rules] skip: $target (not a file)" >&2
    continue
  fi

  lines=$(wc -l < "$target")
  if (( lines > 300 )); then
    echo "$target:1: RUL-01 $lines lines (>300)"
    total_violations=$((total_violations + 1))
  fi

  # Strip fenced blocks by replacing their lines with blanks (keeps line
  # numbers consistent). Then grep -E picks up matches with word boundaries.
  stripped=$(awk '
    /^```/ { in_code = !in_code; print ""; next }
    in_code { print ""; next }
    { print }
  ' "$target")

  while IFS= read -r hit; do
    [[ -z "$hit" ]] && continue
    ln=${hit%%:*}
    echo "$target:$ln: RUL-05 weak-language marker"
    total_violations=$((total_violations + 1))
  done < <(printf '%s\n' "$stripped" | grep -nEi -- "$pattern" || true)
done

if (( total_violations > 0 )); then
  echo "[lint-rules] $total_violations violation(s) across ${#targets[@]} file(s)." >&2
  exit 1
fi

echo "[lint-rules] clean: ${#targets[@]} file(s)." >&2
exit 0
