# set-env-var-doctor

A `/env-doctor` slash command and backing shell script that scans
`.claude/settings.json` for `${VAR}` references (in the top-level `env` block
and any `hooks.*.env` block) and reports which variables are undefined in both
the current shell and a repo-root `.env` file.

The script is designed to run either as a one-shot `/env-doctor` command or as
a non-blocking SessionStart hook — default behaviour is warn-only so a missing
variable doesn't gate your workflow. Set `RULEPACK_ENV_DOCTOR_STRICT=1` to
turn warnings into hard exits.

## What this installs

```
.claude/hooks/check_env_refs.sh
.claude/commands/env-doctor.md
.env.example                        (only if missing — well-known Claude Code vars)
```

## Install

```bash
./install.sh /path/to/your/project
```

Idempotent. Re-runs overwrite the hook and slash command. `.env.example` is
only seeded on first install.

## Usage

In any Claude Code session:

```
/env-doctor
```

Or run the script directly:

```bash
bash .claude/hooks/check_env_refs.sh < /dev/null
```

(The `< /dev/null` tells the script it's not being invoked as a real hook, so
it falls back to `cwd="."` instead of reading a JSON payload.)

### Wire it as a SessionStart hook (optional)

Add this to `.claude/settings.json` to get a warning every session start:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          { "type": "command", "command": ".claude/hooks/check_env_refs.sh" }
        ]
      }
    ]
  }
}
```

The default is non-blocking (exit 0). To make it block instead, export
`RULEPACK_ENV_DOCTOR_STRICT=1` in the shell that runs Claude Code, or include
it in the hook's `env` block.

## Verify

Happy path — no references:

```bash
bash .claude/hooks/check_env_refs.sh < /dev/null
echo "exit=$?"   # expect 0
```

Sad path — add a `${MISSING_THING}` to settings.json's `env` block and re-run;
expect a stderr line listing `MISSING_THING` and still `exit=0` (unless strict
mode is on).

## Notes

- Claude Code **does not auto-load** `.env` files. The doctor reads `.env`
  purely as a *reference* so it can tell you "this variable is documented
  but not exported in your shell". Either `export` the variable before
  launching Claude Code or place it in the `env` block of settings.json —
  which Claude Code *does* read every session.
- The `env` block in settings.json interpolates `${VAR}` from the shell. If
  the shell variable isn't set, Claude Code substitutes an empty string
  silently, which is almost always a bug. That's exactly what the doctor
  flags.
- `.env.example` documents every well-known Claude Code env var (source:
  <https://code.claude.com/docs/en/settings>). If Anthropic adds one, add it
  there and bump the solution version.
- Only well-known Claude Code env vars are documented. `MCP_TIMEOUT` is the
  only MCP-related timeout Claude Code reads — there is no per-tool timeout
  variable.
