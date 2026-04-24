# mcp-server-down-handler

A health-probe script (`check_mcp_health.sh`) plus a fallback rule
(`mcp-fallback.md`) for the case every MCP-using project hits eventually:
a configured MCP server is unreachable at session start, and you need a
principled way to decide whether to proceed.

Addresses:

- **MCP-03** — no graceful handling when an MCP server is down. Without a
  plan, Claude either hard-fails every related task or (worse) invents
  plausible-looking responses to cover the missing tool.

## What this installs

```
.claude/scripts/check_mcp_health.sh       (probe; always exits 0)
.claude/rules/mcp-fallback.md             (the rule; only if missing)
```

## Install

```bash
./install.sh /path/to/your/project
```

Re-runs overwrite the script; the rule file is seeded only on first
install so you can customise the required/optional classification without
losing it.

## What the script does

Shells out to `claude mcp list`, parses the output, and prints:

```
MCP server health
MCP_TIMEOUT=<value or unset> (ms, startup timeout; only MCP timeout env var)

name                | status   | last_error
--------------------+----------+---------------------------------
github              | up       |
postgres            | DOWN     | ✗ Failed to connect
figma               | unknown  |

If any server is DOWN:
  1. Check MCP_TIMEOUT (currently <...>). Bump it if the server is slow to start.
     There is NO per-tool timeout knob — MCP_TIMEOUT is the only one.
  2. Run the built-in /mcp inside a Claude Code session for live status.
  3. Reconcile with .claude/rules/mcp-fallback.md: is this server 'required'
     for the workflow, or 'optional' and safe to proceed without?
```

Exit code is **always 0**. This is a diagnostic tool, not a gate. Do not
wire it into a hook that blocks on non-zero exit — the script never
returns non-zero.

## The rule file

`.claude/rules/mcp-fallback.md` documents:

- `MCP_TIMEOUT` is the only MCP timeout env var that exists in Claude
  Code. There is **no** per-tool timeout env var, and `.mcp.json` has
  no server-level timeout field.
- The built-in `/mcp` slash command shows live connection status
  (more reliable than parsing `claude mcp list`).
- Every project should classify each configured MCP server as
  **required** or **optional** in writing. This changes how you respond
  when the server is down.
- Anti-patterns: a fake per-server timeout field in `.mcp.json`,
  inventing a per-tool timeout env var, hard-failing hooks on
  `claude mcp list` output regressions.

Edit the rule to reflect your project's required/optional MCP servers.

## Usage

From the repo root:

```bash
./.claude/scripts/check_mcp_health.sh
echo "exit=$?"   # always 0
```

Run it before starting work on any session that depends on an MCP server,
or at the top of every CI job that shells out to Claude.

## Verify

Happy path — no MCP servers configured:

```bash
./.claude/scripts/check_mcp_health.sh
# expect: "no MCP servers configured" row, exit 0
```

Happy path — CLI not installed (runs inside a minimal container):

```bash
PATH=/bin:/usr/bin ./.claude/scripts/check_mcp_health.sh
# expect: "'claude' CLI not on PATH" row, exit 0
```

Hook-free dry-run with a fake PATH (no payload required — the script
doesn't read stdin):

```bash
./.claude/scripts/check_mcp_health.sh
```

## When NOT to use

- You don't use MCP at all. The rule is obvious waste; skip the solution.
- You already have a dedicated MCP orchestration layer (a sidecar proxy,
  a watchdog process) that reports health through its own channel. Your
  layer is the source of truth; Claude Code's view may lag.
- Your workflow tolerates every MCP server being optional. Then the rule
  simplifies to "proceed on any status" and the script is just nice
  printing — your call whether that's worth installing.

## Notes

- Parsing `claude mcp list` output is best-effort. The human-readable
  format has shifted across releases; the script falls back to
  `status=unknown` when it can't classify a line. That's by design —
  printing "unknown" is more honest than guessing.
- The script respects `MCP_TIMEOUT` if set; it does not enforce any
  timeout of its own on `claude mcp list` because that subcommand
  returns configured servers instantly regardless of liveness.
- If you need programmatic machine-readable MCP health, consider
  instrumenting your own MCP servers with health endpoints rather than
  scraping the CLI.
