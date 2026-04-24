#!/usr/bin/env bash
# scan_for_secrets.sh — standalone CI variant of the SessionStart hook.
# Runs the same scan against .claude/**/*.md, .claude/**/*.json, and
# CLAUDE.md, but is NOT a Claude Code hook (no stdin JSON; exits 1 on a
# match so CI runners treat it as a normal failing step).
#
# Usage:
#   ./.claude/scripts/scan_for_secrets.sh             # scan current repo
#   ./.claude/scripts/scan_for_secrets.sh path/to/dir # scan a specific dir
#
# Exits 1 (not 2) on any match, 0 if clean — so CI runners treat it as a
# normal failing step.

set -euo pipefail

cwd="${1:-$(pwd)}"

if [[ ! -d "$cwd" ]]; then
  echo "[scan-for-secrets] not a directory: $cwd" >&2
  exit 1
fi

targets=()
if [[ -d "$cwd/.claude" ]]; then
  while IFS= read -r -d '' f; do
    targets+=("$f")
  done < <(find "$cwd/.claude" -type f \( -name '*.md' -o -name '*.json' \) -print0 2>/dev/null)
fi
if [[ -f "$cwd/CLAUDE.md" ]]; then
  targets+=("$cwd/CLAUDE.md")
fi

if (( ${#targets[@]} == 0 )); then
  echo "[scan-for-secrets] no .claude/**/*.{md,json} or CLAUDE.md under $cwd — nothing to scan." >&2
  exit 0
fi

specific_patterns=(
  'sk-[A-Za-z0-9_\-]{20,}'
  'ghp_[A-Za-z0-9]{36}'
  'AKIA[0-9A-Z]{16}'
)
generic_pattern='(api[_-]?key|secret|password|token|bearer)[[:space:]]*[:=][[:space:]]*["'"'"'][A-Za-z0-9_\-/+=]{20,}["'"'"']'

hits=0
for target in "${targets[@]}"; do
  for pat in "${specific_patterns[@]}"; do
    if matches=$(grep -nE -- "$pat" "$target" 2>/dev/null); then
      while IFS= read -r line; do
        [[ -z "$line" ]] && continue
        echo "${target}:${line}"
        hits=$((hits + 1))
      done <<<"$matches"
    fi
  done
  if matches=$(grep -niE -- "$generic_pattern" "$target" 2>/dev/null); then
    while IFS= read -r line; do
      [[ -z "$line" ]] && continue
      echo "${target}:${line}"
      hits=$((hits + 1))
    done <<<"$matches"
  fi
done

if (( hits > 0 )); then
  echo "[scan-for-secrets] $hits match(es). Rotate the leaked credentials; reference them via \${VAR} in settings.json 'env' and export from your shell." >&2
  exit 1
fi

echo "[scan-for-secrets] clean: ${#targets[@]} file(s) scanned under $cwd." >&2
exit 0
