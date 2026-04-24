#!/usr/bin/env bash
# check_env_refs.sh
# Scans .claude/settings.json for ${VAR} references and warns about any that
# aren't defined in the current shell or in a repo-root .env file.
#
# Contract: reads the hook payload from stdin as JSON (real Claude Code hook
# contract — no CLAUDE_* per-call env vars). Safe to invoke directly too; the
# `cwd` defaults to `.` when stdin isn't a hook payload.
#
# Exit 0 by default — this is a "warn but don't block" doctor. If you want it
# to gate SessionStart, set RULEPACK_ENV_DOCTOR_STRICT=1 and the script will
# exit 2 when any reference is unresolved.

set -euo pipefail

# Be tolerant of direct invocation: if stdin is a TTY, there's no hook payload.
input=""
if [[ ! -t 0 ]]; then
  input=$(cat)
fi

cwd="."
if [[ -n "$input" ]]; then
  cwd=$(jq -r '.cwd // "."' <<<"$input" 2>/dev/null || echo ".")
fi

settings="$cwd/.claude/settings.json"
if [[ ! -f "$settings" ]]; then
  echo "[env-doctor] no $settings; nothing to check." >&2
  exit 0
fi

if ! jq -e . "$settings" >/dev/null 2>&1; then
  echo "[env-doctor] $settings is not valid JSON; run validate_settings.sh first." >&2
  exit 0
fi

# Pull every string value under top-level .env and under .hooks.*.env (hook
# entries also accept an env block).
refs=$(jq -r '
  [
    (.env // {} | to_entries[] | .value),
    (.hooks // {} | to_entries[] | .value[]? | .env // {} | to_entries[] | .value),
    (.hooks // {} | to_entries[] | .value[]? | .hooks[]? | .env // {} | to_entries[] | .value)
  ]
  | map(select(type == "string"))
  | .[]
' "$settings" 2>/dev/null || true)

# Extract ${VAR} names. Accept $VAR too but prefer ${VAR} which is what most
# configs use. Names are POSIX: [A-Za-z_][A-Za-z0-9_]*.
vars=$(printf '%s\n' "$refs" \
  | grep -oE '\$\{[A-Za-z_][A-Za-z0-9_]*\}|\$[A-Za-z_][A-Za-z0-9_]*' \
  | sed -E 's/^\$\{?//; s/\}$//' \
  | sort -u)

if [[ -z "$vars" ]]; then
  echo "[env-doctor] no \${VAR} references found in env/hooks.*.env blocks — nothing to check." >&2
  exit 0
fi

# Load .env at repo root, if present, into a keyset.
env_file="$cwd/.env"
defined_in_dotenv=""
if [[ -f "$env_file" ]]; then
  defined_in_dotenv=$(grep -E '^[[:space:]]*[A-Za-z_][A-Za-z0-9_]*[[:space:]]*=' "$env_file" \
    | sed -E 's/^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)[[:space:]]*=.*/\1/' \
    | sort -u)
fi

missing=""
while IFS= read -r name; do
  [[ -z "$name" ]] && continue
  # Defined in shell?
  if [[ -n "${!name:-}" ]]; then
    continue
  fi
  # Defined in .env?
  if [[ -n "$defined_in_dotenv" ]] && grep -Fxq -- "$name" <<<"$defined_in_dotenv"; then
    continue
  fi
  missing+="$name "
done <<<"$vars"

if [[ -z "${missing// /}" ]]; then
  echo "[env-doctor] all \${VAR} references in $settings resolve from shell or .env." >&2
  exit 0
fi

echo "[env-doctor] unresolved variable references: ${missing% }" >&2
echo "[env-doctor] define them in the shell or in $cwd/.env (see .env.example for well-known Claude Code vars)." >&2

if [[ "${RULEPACK_ENV_DOCTOR_STRICT:-0}" == "1" ]]; then
  exit 2
fi
exit 0
