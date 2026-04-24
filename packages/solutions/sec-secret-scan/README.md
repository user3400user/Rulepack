# sec-secret-scan

A `SessionStart` hook (plus a standalone CI variant) that greps `.claude/**/*.md`,
`.claude/**/*.json`, and `CLAUDE.md` for plaintext secrets at session start.
Surfaces a red stderr warning listing every hit. Pair with a pre-commit scanner
(`gitleaks`, `detect-secrets`, `trufflehog`) for real blocking — Claude Code's
`SessionStart` hook cannot stop the session from starting on exit 2, only show
the stderr message.

Addresses:

- **SEC-04** — plaintext secret in rules / commands / settings files.
- **SEC-09** — plaintext secret inside `settings.json`'s `env` block.

The generic assignment regex (`(api_key|secret|password|token|bearer) = "…"`)
catches SEC-09 because `env: { ANTHROPIC_API_KEY: "sk-…" }` values are matched
by the same rule that flags `api_key = "sk-…"` in a markdown file.

## What this installs

```
.claude/hooks/scan_for_secrets.sh          (SessionStart hook, exit 2 surfaces stderr)
.claude/scripts/scan_for_secrets.sh        (standalone CI, exit 1 on hits)
.claude/settings.example.json              (2-line hook-registration snippet)
```

Plus a settings.json fragment you need to merge manually:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/scan_for_secrets.sh" }
        ]
      }
    ]
  }
}
```

## Install

```bash
./install.sh /path/to/your/project
```

Re-runs overwrite the scripts (they're the canonical copies) and the example
settings file.

## What gets detected

| Pattern | Matches |
|---|---|
| `sk-[A-Za-z0-9_\-]{20,}` | Anthropic / OpenAI-style keys (`sk-ant-…`, `sk-proj-…`) |
| `ghp_[A-Za-z0-9]{36}` | GitHub personal access tokens |
| `AKIA[0-9A-Z]{16}` | AWS access key IDs |
| `(api_key\|secret\|password\|token\|bearer) = "…"` | Generic token assignments (case-insensitive, value >= 20 chars) |

The generic rule covers quoted values with double or single quotes and both
`=` and `:` separators — that's how it picks up JSON `"env": { "X": "sk-…" }`.

## Verify

Happy path — scan a clean tree:

```bash
./.claude/scripts/scan_for_secrets.sh
echo "exit=$?"   # expect 0
```

Sad path — drop a fake key in and re-run:

```bash
mkdir -p /tmp/secret-scan-demo/.claude
echo 'api_key = "sk-ant-faketokenvaluefortestingonly12345"' \
  > /tmp/secret-scan-demo/.claude/notes.md
./.claude/scripts/scan_for_secrets.sh /tmp/secret-scan-demo
echo "exit=$?"   # expect 1; one match reported
rm -rf /tmp/secret-scan-demo
```

Hook dry-run (simulate a real SessionStart payload):

```bash
printf '%s' '{"hook_event_name":"SessionStart","cwd":"'$PWD'","source":"startup"}' \
  | ./.claude/hooks/scan_for_secrets.sh
echo "exit=$?"   # expect 0 on a clean repo, 2 if anything matches
```

## When NOT to use

- Your secrets scanner of record is already a pre-commit hook (`gitleaks`,
  `detect-secrets`, `trufflehog`) AND you've confirmed it's running. This hook
  is the last line of defence right before a session starts; it doesn't
  replace commit-time scanning, it catches the case where something slipped
  through and was committed anyway.
- You keep live credentials in `.env` (not `.claude/`) — then pair this with
  a gitignore rule, not this hook.
- Your workflow depends on committing example secrets with real-looking
  shapes (fixtures, docs). Mark those with a sentinel the regex can't match
  (e.g. `sk-EXAMPLE-KEY` — under 20 chars after `sk-`, so the rule won't
  fire).

## Notes

- The hook reads the payload from **stdin** as JSON. It does **not** rely on
  any `CLAUDE_*` env vars — those are not part of the real hook contract.
- Exit 2 from `SessionStart` only surfaces stderr to the user; Claude Code
  still starts the session. Per the `Exit code 2 behavior per event` table
  in `/docs/en/hooks`, the events that actually block on exit 2 include
  `PreToolUse`, `UserPromptSubmit`, `Stop`, `SubagentStop`, `PreCompact`,
  `Elicitation`, `ElicitationResult`, `PostToolBatch`, `TeammateIdle`,
  `TaskCreated`, `TaskCompleted`, `ConfigChange`, and `WorktreeCreate`.
  `SessionStart` (and every other observer-only event) just surfaces
  stderr. This hook is therefore a transcript-level warning, not an
  enforcement layer. For real blocking, wire `gitleaks` or similar into a
  pre-commit hook AND a CI step.
- The CI script exits 1 on any match so CI runners treat it as a normal
  failure. Wire it into a pre-commit or pipeline step that blocks merges.
- False positives: anything where a 20+ char value happens to follow
  `token =` / `password:` / etc. The regex is deliberately generous; prefer
  a false positive you can quickly dismiss over a missed real key.
