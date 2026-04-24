#!/usr/bin/env bash
# scan_for_secrets.sh
# SessionStart hook. Greps .claude/**/*.md, .claude/**/*.json, and CLAUDE.md
# for plaintext secrets before Claude Code loads the session.
#
# Contract: reads the hook payload from stdin as JSON (real Claude Code hook
# contract — no CLAUDE_* per-call env vars). Uses `jq` to pull `cwd`.
#   Exit 0 -> no secrets found, session continues.
#   Exit 2 -> stderr is shown to the user in the transcript. SessionStart
#             cannot actually block the session on exit 2 per the Claude Code
#             hooks contract; we still return 2 so the transcript marks the
#             hook as failed (red chrome) and a human reviewer notices.
#
# Detects:
#   - sk-[A-Za-z0-9_\-]{20,}      Anthropic / OpenAI-style keys
#   - ghp_[A-Za-z0-9]{36}         GitHub personal access tokens
#   - AKIA[0-9A-Z]{16}            AWS access key IDs
#   - generic token assignments   (api_key|secret|password|token|bearer = "...")
#     — this is what catches plaintext values inside settings.json's `env`
#     block, covering SEC-09.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

# Only act on SessionStart.
if [[ "$event" != "SessionStart" ]]; then
  exit 0
fi

if [[ ! -d "$cwd" ]]; then
  # Nothing to scan; don't block.
  exit 0
fi

# Collect scan targets: .claude/**/*.md, .claude/**/*.json, and CLAUDE.md at
# repo root. Use -print0 / read -d '' so paths with spaces survive.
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
  exit 0
fi

# Patterns. All are ERE (grep -E). The generic assignment is case-insensitive
# (grep -i); the vendor-prefix patterns are case-sensitive so lowercase "AKIA"
# in prose doesn't trip the AWS rule.
specific_patterns=(
  'sk-[A-Za-z0-9_\-]{20,}'
  'ghp_[A-Za-z0-9]{36}'
  'AKIA[0-9A-Z]{16}'
)
generic_pattern='(api[_-]?key|secret|password|token|bearer)[[:space:]]*[:=][[:space:]]*["'"'"'][A-Za-z0-9_\-/+=]{20,}["'"'"']'

hits=0
for target in "${targets[@]}"; do
  # Vendor-prefix patterns (case-sensitive).
  for pat in "${specific_patterns[@]}"; do
    if matches=$(grep -nE -- "$pat" "$target" 2>/dev/null); then
      while IFS= read -r line; do
        [[ -z "$line" ]] && continue
        echo "${target}:${line}" >&2
        hits=$((hits + 1))
      done <<<"$matches"
    fi
  done
  # Generic assignment (case-insensitive).
  if matches=$(grep -niE -- "$generic_pattern" "$target" 2>/dev/null); then
    while IFS= read -r line; do
      [[ -z "$line" ]] && continue
      echo "${target}:${line}" >&2
      hits=$((hits + 1))
    done <<<"$matches"
  fi
done

if (( hits > 0 )); then
  echo "[scan-for-secrets] $hits plaintext-secret match(es) in .claude/ or CLAUDE.md — rotate and remove before starting a session." >&2
  echo "[scan-for-secrets] move values out of committed files and reference them via \${VAR} in settings.json 'env' block, then export the var in your shell." >&2
  exit 2
fi

exit 0
