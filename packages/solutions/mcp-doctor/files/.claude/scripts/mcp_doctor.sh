#!/usr/bin/env bash
# mcp_doctor.sh
# Validates the local MCP setup:
#   1) runs `claude mcp list` and prints the server inventory
#   2) parses `.mcp.json` (if present) with jq to catch syntax errors
#   3) flags likely tool-name collisions between servers by comparing
#      the stem of each server's name — MCP exposes tools under the
#      configured server name, so two servers named `search` and
#      `search-web` will both offer a tool-prefix the agent has to
#      disambiguate; the tool names themselves are defined by each
#      server, so exact collisions are rare but possible.
#
# Exits 0 on OK or WARN, non-zero only if something is genuinely broken
# (CLI missing, .mcp.json unreadable).

set -euo pipefail

status="OK"
fail() { status="ERROR"; echo "[mcp-doctor] ERROR: $*" >&2; }
warn() { if [[ "$status" == "OK" ]]; then status="WARN"; fi; echo "[mcp-doctor] WARN: $*" >&2; }

echo "[mcp-doctor] MCP_TIMEOUT (startup timeout, ms) = ${MCP_TIMEOUT:-unset}"

# 1) claude mcp list
if ! command -v claude >/dev/null 2>&1; then
  fail "'claude' CLI not found on PATH. Install Claude Code CLI first."
else
  echo "[mcp-doctor] claude mcp list:"
  if ! claude mcp list 2>&1; then
    fail "'claude mcp list' exited non-zero. Check the CLI config."
  fi
fi

# 2) .mcp.json validity
mcp_file=".mcp.json"
if [[ -f "$mcp_file" ]]; then
  if ! jq -e . "$mcp_file" >/dev/null 2>&1; then
    fail "$mcp_file failed to parse as JSON. Run: jq . $mcp_file"
  else
    echo "[mcp-doctor] $mcp_file parses OK."

    # 3) collision check: extract server names; flag if two differ only by
    # separator characters (dash/underscore/space) after lowercasing.
    names=$(jq -r '.mcpServers // {} | keys[]' "$mcp_file" 2>/dev/null || true)
    if [[ -n "$names" ]]; then
      norm=$(echo "$names" | tr '[:upper:]' '[:lower:]' | tr -d '_- ')
      dups=$(echo "$norm" | sort | uniq -d)
      if [[ -n "$dups" ]]; then
        warn "server names may collide after normalization: $(echo "$dups" | tr '\n' ' ')"
      fi

      # Additionally: warn if any server lacks a `command` / `url` — misconfig.
      bad=$(jq -r '.mcpServers // {} | to_entries[] | select((.value.command // .value.url) | not) | .key' "$mcp_file" 2>/dev/null || true)
      if [[ -n "$bad" ]]; then
        warn "these servers have neither 'command' nor 'url': $(echo "$bad" | tr '\n' ' ')"
      fi
    fi
  fi
else
  echo "[mcp-doctor] no .mcp.json at repo root (that's fine if you only use user-scope servers)."
fi

echo "[mcp-doctor] status: $status"
[[ "$status" == "ERROR" ]] && exit 1
exit 0
