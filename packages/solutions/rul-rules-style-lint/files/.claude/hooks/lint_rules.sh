#!/usr/bin/env bash
# lint_rules.sh
# PostToolUse(Edit) hook. Lints .claude/rules/*.md files edited in this turn
# for two quality markers:
#   RUL-01: max 300 lines per file.
#   RUL-05: no weak-language markers (should, try to, maybe, if possible).
#
# Contract: reads the hook payload from stdin as JSON (real Claude Code hook
# contract — no CLAUDE_* per-call env vars). Emits diagnostics on stderr.
# Exits 0 even when violations are found — PostToolUse(Edit) is observational,
# not a gate. If the script itself fails, exits non-zero.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
tool_name=$(jq -r '.tool_name // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

# Only act on PostToolUse(Edit) and PostToolUse(Write). Matcher in settings.json
# should already narrow; we defend in depth.
if [[ "$event" != "PostToolUse" ]]; then
  exit 0
fi
case "$tool_name" in
  Edit|Write|MultiEdit) ;;
  *) exit 0 ;;
esac

# Extract the file_path the edit targeted. Keys differ slightly by tool name:
# Edit/Write use `file_path`; MultiEdit uses `file_path` at the top level.
file_path=$(jq -r '.tool_input.file_path // .tool_input.path // ""' <<<"$input")

# Only lint rule files.
case "$file_path" in
  */.claude/rules/*.md) ;;
  *) exit 0 ;;
esac

# Prefer absolute path; tool_input.file_path is usually absolute but we guard.
target="$file_path"
if [[ "$target" != /* ]]; then
  target="$cwd/$target"
fi

if [[ ! -f "$target" ]]; then
  # File may have been deleted in this turn — nothing to lint.
  exit 0
fi

violations=0

# RUL-01: line count cap.
lines=$(wc -l < "$target")
if (( lines > 300 )); then
  echo "[lint-rules] $target: $lines lines (>300). Split into sub-rules; rule files should stay skimmable." >&2
  violations=$((violations + 1))
fi

# RUL-05: weak-language markers. Whole-word, case-insensitive. Skip fenced
# code blocks so quoted examples don't false-positive.
#
# Implementation notes:
#   - `\b` word boundaries are reliable in grep -E on GNU/BSD grep but not
#     portable in POSIX awk (mawk in particular rejects them). We therefore
#     strip fenced blocks with awk (preserving original line numbers via a
#     sentinel empty line) and then grep -E on the result.
weak_patterns=(
  '\bshould\b'
  '\btry to\b'
  '\bmaybe\b'
  '\bif possible\b'
)
pattern=$(IFS='|'; echo "${weak_patterns[*]}")

# Strip fenced code blocks by replacing their lines with blanks, keeping the
# total line count identical so line numbers from the filtered stream still
# map back to the original file.
stripped=$(awk '
  /^```/ { in_code = !in_code; print ""; next }
  in_code { print ""; next }
  { print }
' "$target")

while IFS= read -r hit; do
  [[ -z "$hit" ]] && continue
  # grep -n output format: "<line>:<match>"
  ln=${hit%%:*}
  echo "[lint-rules] $target:$ln weak-language marker" >&2
  violations=$((violations + 1))
done < <(printf '%s\n' "$stripped" | grep -nEi -- "$pattern" || true)

if (( violations > 0 )); then
  echo "[lint-rules] $violations violation(s) in $target. See .claude/rules/_lint.sh for pattern list." >&2
fi

exit 0
