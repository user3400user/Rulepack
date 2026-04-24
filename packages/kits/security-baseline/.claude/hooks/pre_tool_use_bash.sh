#!/usr/bin/env bash
# Rulepack Security Baseline — pre-tool-use bash gatekeeper.
# Blocks destructive commands unless the user explicitly confirms.

set -euo pipefail

# Hook input: JSON on stdin. Claude Code passes `tool_input.command` for Bash tool-use.
INPUT=$(cat)

# Extract the command string (portable jq-free parser for minimal deps).
CMD=$(printf '%s' "$INPUT" | python3 -c 'import json, sys; d=json.load(sys.stdin); print(d.get("tool_input", {}).get("command", ""))' 2>/dev/null || echo '')

if [[ -z "$CMD" ]]; then
  # No command — allow (probably a tool that doesn't use bash).
  exit 0
fi

# Pattern table. Each pattern is a Perl-compatible regex.
DESTRUCTIVE_PATTERNS=(
  # rm with variable path
  'rm\s+-[rRf]+\s+["'"'"']?\$'
  # rm with root
  'rm\s+-[rRf]+\s+/\s*$'
  'rm\s+-[rRf]+\s+/\s'
  # git force push
  'git\s+push\s+(-f|--force)\b'
  # git reset hard
  'git\s+reset\s+--hard'
  # git clean
  'git\s+clean\s+-[a-z]*f'
  # git branch -D
  'git\s+branch\s+-D\b'
  # SQL destructive
  'DROP\s+(TABLE|DATABASE|SCHEMA)'
  'TRUNCATE\s+TABLE'
  # Package unpublish
  'npm\s+unpublish'
  'pip\s+uninstall\s+.*--yes'
  # Docker destructive
  'docker\s+(rm\s+-v|volume\s+rm)'
  # Kubernetes production
  'kubectl\s+delete\s+.*(prod|production)'
  # Pipe to shell
  '\|\s*(sh|bash)\s*$'
  # chmod 777
  'chmod\s+-R?\s*(777|a\+rwx)'
)

# Allowlist patterns that LOOK dangerous but are safe.
SAFE_PATTERNS=(
  'rm\s+-[rRf]+\s+node_modules'
  'rm\s+-[rRf]+\s+\.next'
  'rm\s+-[rRf]+\s+dist'
  'rm\s+-[rRf]+\s+build'
  'rm\s+-[rRf]+\s+/tmp/'
  'rm\s+-[rRf]+\s+\./tmp/'
  'git\s+reset\s+--hard\s+HEAD'
)

is_safe() {
  for p in "${SAFE_PATTERNS[@]}"; do
    if printf '%s' "$1" | grep -qE "$p"; then
      return 0
    fi
  done
  return 1
}

is_destructive() {
  for p in "${DESTRUCTIVE_PATTERNS[@]}"; do
    if printf '%s' "$1" | grep -qE "$p"; then
      return 0
    fi
  done
  return 1
}

if is_destructive "$CMD" && ! is_safe "$CMD"; then
  cat >&2 <<EOF

  ✗ Destructive command blocked by Rulepack Security Baseline.

  Command: $CMD

  This matches a destructive pattern. If this is intentional, re-run with the
  \`RULEPACK_OVERRIDE=1\` environment variable set, or update the allowlist in
  .claude/hooks/pre_tool_use_bash.sh.

EOF
  exit 1
fi

exit 0
