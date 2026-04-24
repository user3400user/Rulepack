# MCP fallback — what to do when a server is down

## The rule

Before every session that depends on an MCP server, know which servers are
**required** and which are **optional**. When a required server is
unreachable, stop and fix the connection before working. When an optional
server is unreachable, proceed without it and note in your output which
tools you had to skip.

## Startup-time symptoms

The most common failure shape is the MCP client giving up while the server
is still initialising. The knob to adjust is `MCP_TIMEOUT` (milliseconds).
That is the **only** MCP timeout env var Claude Code exposes — there is
no per-tool timeout env var, and `.mcp.json` has no server-level timeout
field either. If someone tells you to set one, they're confusing Claude
Code with another MCP client.

Bump `MCP_TIMEOUT` if a server legitimately needs longer to come up:

```bash
export MCP_TIMEOUT=60000   # 60s startup budget
claude
```

Then verify with the built-in slash command:

```
/mcp
```

`/mcp` shows current connection status for every configured server. Use
it as the ground truth; `claude mcp list` shows configured servers but its
status output format has shifted over releases.

## Running the health script

`.claude/scripts/check_mcp_health.sh` shells out to `claude mcp list` and
prints a table:

```
name                | status   | last_error
--------------------+----------+---------------------------------
github              | up       |
filesystem          | DOWN     | ✗ Failed to connect
postgres            | unknown  |
```

The script always exits 0 — it's a diagnostic, not a gate. Wire it into
your SessionStart flow if you want the table in the transcript; don't
make hook behaviour depend on its exit code.

## Decide: required or optional?

For each MCP server, answer:

- **Required** — the session is pointless without its tools. Example: a
  workflow that edits Figma files via the Figma MCP. If Figma is down,
  stop and fix. Do not try to proceed with clever workarounds.
- **Optional** — the tools are nice-to-have. Example: a GitHub MCP you
  use to auto-link PRs in commit messages. If it's down, commit the
  messages anyway.

Write this classification down in your project's `CLAUDE.md` or a rule
file so you don't re-derive it under pressure:

```text
## MCP servers
- required: github, postgres
- optional: firecrawl, figma
```

## When a required server is down

1. Run `check_mcp_health.sh` (or `/mcp`) and capture the `last_error`.
2. Check `MCP_TIMEOUT` wasn't set too low. Default is 30000 ms in recent
   releases; some servers (e.g. those that boot a database) need more.
3. Check the server's own logs. Most stdio MCP servers write to stderr —
   scroll the Claude Code debug output with `claude --debug mcp` to see
   what they emitted.
4. Reproduce the server startup outside Claude Code by running its
   launch command manually. If that fails, the problem is not Claude
   Code.
5. Do not start working. An hour debugging beats three hours of "why
   did Claude make up this file?" when the real issue is a missing
   tool.

## When an optional server is down

1. Note it at the top of your reply for the user's transcript.
2. Name the specific tools you'll skip. Don't just say "MCP is down".
3. Proceed with the rest of the plan. Do not improvise replacements for
   the missing tools unless the user explicitly asks.

## Anti-patterns

- Adding a fake per-server timeout field to `.mcp.json`. The schema does
  not accept one; the value is silently ignored. Use the `MCP_TIMEOUT`
  env var instead.
- Inventing a per-tool timeout env var. None exists in Claude Code.
- Calling `claude mcp list` in a hook and hard-failing the hook on any
  non-zero or non-empty stderr. The output format isn't a stable contract;
  script regressions will break every session.
- Assuming that "connected" in the built-in `/mcp` means "tools work".
  Some servers connect but return errors on every call. Spot-check the
  actual tools you plan to use.
- Treating optional and required servers identically. A down Firecrawl
  does not need the same response as a down Postgres.

## Example

```text
> User: Summarise the open GitHub issues assigned to me.
> [pre-session] check_mcp_health.sh ran; `github` is DOWN, `last_error: Timed out`.
> [SessionStart] MCP_TIMEOUT is 15000; default is 30000; bump it.
> $ export MCP_TIMEOUT=60000
> $ /mcp      # confirm github is now connected
> [Claude]: github is up. Fetching issues now.
```

Versus the anti-pattern:

```text
> [pre-session] `github` DOWN, last_error unknown.
> [Claude]: I don't have access to GitHub so I'll invent a plausible list.
```

## See also

- `.claude/scripts/check_mcp_health.sh` — the health probe this rule
  references.
- Claude Code docs: connecting MCP servers, environment variables
  (<https://code.claude.com/docs/en/mcp>,
  <https://code.claude.com/docs/en/env-vars>).
