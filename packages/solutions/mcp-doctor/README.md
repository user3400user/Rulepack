# mcp-doctor

A `/mcp-doctor` slash command and a backing shell script that triage your MCP
setup in one pass:

1. Runs `claude mcp list` and prints the server inventory.
2. Parses `.mcp.json` (if present) with `jq` so you catch JSON syntax errors
   before Claude Code silently falls back to zero servers.
3. Flags likely server-name collisions and servers missing both `command`
   and `url`.

## What this installs

```
.claude/commands/mcp-doctor.md
.claude/scripts/mcp_doctor.sh
```

## Install

```bash
./install.sh /path/to/your/project
```

Idempotent — re-runs overwrite both files.

## Usage

In any Claude Code session:

```
/mcp-doctor
```

Or run the script directly:

```bash
.claude/scripts/mcp_doctor.sh
```

Sample output:

```
[mcp-doctor] MCP_TIMEOUT (startup timeout, ms) = 30000
[mcp-doctor] claude mcp list:
  search         stdio    my-app@workspace
  fs             stdio    filesystem-mcp
[mcp-doctor] .mcp.json parses OK.
[mcp-doctor] status: OK
```

## Verify

```bash
.claude/scripts/mcp_doctor.sh
echo "exit=$?"
```

Break `.mcp.json` (add a trailing comma) and re-run to see the error path.

## Notes

- `MCP_TIMEOUT` is the only MCP timeout env var Claude Code reads — it sets
  the startup timeout in milliseconds. There is no per-tool timeout knob.
  Keep individual MCP tools fast on the server side.
- The script needs `jq` and, to be useful, the Claude Code CLI on `PATH`. It
  still returns partial output when `claude` isn't installed, so you can run
  it in CI as a pure `.mcp.json` linter.
