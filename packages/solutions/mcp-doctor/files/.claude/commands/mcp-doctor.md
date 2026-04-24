---
description: Diagnose MCP config — list servers, validate .mcp.json, flag tool-name collisions
---

Run the MCP doctor script and summarize its output for the user.

## Steps

1. Run `.claude/scripts/mcp_doctor.sh` from the project root. Capture stdout
   and stderr.
2. Read the script's output and reply with:
   - A one-line status (OK / WARN / ERROR).
   - The list of configured servers (names + transport kind).
   - Any JSON-parse errors on `.mcp.json`.
   - Any warnings about tool-name collisions between servers.
3. If there are errors, suggest the specific fix (e.g. "fix the trailing
   comma on line N", "rename `search` in server A to `search_web` to avoid
   collision with server B").

## Notes

- The only timeout env var Claude Code reads for MCP is `MCP_TIMEOUT` (startup
  timeout in milliseconds). There is no per-tool timeout knob — don't suggest
  one.
- If `claude mcp list` fails, it's usually because the Claude Code CLI isn't
  on `PATH` in the shell the hook runs under. Tell the user to check their
  shell `PATH`, not to debug the script.
