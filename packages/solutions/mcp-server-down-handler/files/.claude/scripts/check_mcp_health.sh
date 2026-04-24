#!/usr/bin/env bash
# check_mcp_health.sh
# Informational health probe for the MCP servers Claude Code knows about.
# Shells out to `claude mcp list`, parses the human-readable output, and
# prints a compact table: name | status | last_error.
#
# Exits 0 unconditionally. This script is a diagnostic tool, not a gate.
# If you want to block on unhealthy servers, read the output and act on it
# yourself — hard-failing a hook on an unreachable optional MCP server is
# almost always the wrong default.
#
# Respects MCP_TIMEOUT (milliseconds; the only MCP timeout env var). If your
# servers are timing out at startup, bump MCP_TIMEOUT before blaming the
# servers.

set -u

bold() { printf '\033[1m%s\033[0m' "$1"; }

printf '%s\n' "$(bold 'MCP server health')"
printf 'MCP_TIMEOUT=%s (ms, startup timeout; only MCP timeout env var)\n\n' "${MCP_TIMEOUT:-<unset, default applies>}"

# Bail early if `claude` isn't on PATH. This is common inside containers and
# CI where the user ran the script without installing the CLI.
if ! command -v claude >/dev/null 2>&1; then
  echo "name                | status   | last_error"
  echo "--------------------+----------+---------------------------------"
  echo "<none>              | unknown  | 'claude' CLI not on PATH"
  echo ""
  echo "Install the Claude Code CLI or run this script in a shell where it's available."
  exit 0
fi

# `claude mcp list` prints one line per configured server in the form:
#   <name>: <command or url> - <status>
# where status is one of (seen in the wild, not documented formally):
#   "✓ Connected"
#   "✗ Failed to connect" / "✗ Disconnected"
#   "⏱ Timed out"  (less common)
# We parse defensively: anything after the last "- " is treated as status,
# and if we see "✗" or "Failed" or "Timed out" we flag it as down.
raw=$(claude mcp list 2>&1 || true)

# If the CLI reports no servers, show that and stop.
if [[ -z "$raw" ]] || grep -qiE '^(no mcp servers|no servers configured)' <<<"$raw"; then
  echo "name                | status   | last_error"
  echo "--------------------+----------+---------------------------------"
  echo "<none>              | n/a      | no MCP servers configured"
  echo ""
  echo "Add one with: claude mcp add <name> --transport <stdio|http|sse> ..."
  exit 0
fi

echo "name                | status   | last_error"
echo "--------------------+----------+---------------------------------"

# Parse each line. A line that doesn't match the server-entry shape (e.g. a
# header line the CLI prints) is ignored.
while IFS= read -r line; do
  [[ -z "$line" ]] && continue
  # Must contain a ": " name/value split.
  if ! [[ "$line" == *": "* ]]; then
    continue
  fi
  name="${line%%:*}"
  name="${name// /}"
  # Skip empty names (defensive against weird CLI output).
  [[ -z "$name" ]] && continue

  # Drop the last " - <status>" chunk, if present. Otherwise treat the
  # entire rest-of-line as the command and status as "unknown".
  rest="${line#*: }"
  status="unknown"
  last_error=""
  if [[ "$rest" == *" - "* ]]; then
    status_part="${rest##* - }"
    case "$status_part" in
      *"✓"*|*Connected*|*ok*|*OK*)
        status="up"
        ;;
      *"✗"*|*Failed*|*Disconnected*|*"Timed out"*|*timeout*)
        status="DOWN"
        last_error="$status_part"
        ;;
      *)
        status="unknown"
        last_error="$status_part"
        ;;
    esac
  fi

  # Truncate for table alignment.
  printf '%-19s | %-8s | %s\n' "${name:0:19}" "$status" "${last_error:0:33}"
done <<<"$raw"

echo ""
echo "If any server is DOWN:"
echo "  1. Check MCP_TIMEOUT (currently ${MCP_TIMEOUT:-<unset>}). Bump it if the server is slow to start."
echo "     There is NO per-tool timeout knob — MCP_TIMEOUT is the only one."
echo "  2. Run the built-in /mcp inside a Claude Code session for live status."
echo "  3. Reconcile with .claude/rules/mcp-fallback.md: is this server 'required'"
echo "     for the workflow, or 'optional' and safe to proceed without?"

exit 0
