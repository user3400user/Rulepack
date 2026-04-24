-- Seed the third batch of bundled solutions. Metadata goes into `solutions`
-- and each bundled file's content is inlined into `solution_files` via dollar-
-- quoted strings so we don't have to escape the script bodies.
--
-- Batch 3 (brings total to 15/15):
--   sec-secret-scan               (security / intermediate)
--   hok-timeout-wrapper           (hooks / intermediate)
--   cmd-commands-linter           (commands / beginner)
--   mcp-server-down-handler       (mcp / intermediate)
--   rul-rule-examples-lint        (rules / beginner)
--
-- Checksums are seed-time placeholders (64-char hex). Each solution gets a
-- visually-distinct placeholder so a row-by-row review can spot a missed
-- server-side recomputation at a glance. Real values are recomputed server-
-- side when files are (re)published.

-- ==========================================================================
-- solutions rows
-- ==========================================================================
with b as (select id from brands where slug = 'rulepack')
insert into solutions (id, brand_id, title, category, stack_tags, skill_level, addresses_checks, current_version, is_pro_only, is_active)
values
  ('sec-secret-scan', (select id from b),
    'SessionStart secret scanner for .claude/ and CLAUDE.md',
    'security', array['agnostic'], 'intermediate',
    array['SEC-04','SEC-09'], '1.0.0', true, true),

  ('hok-timeout-wrapper', (select id from b),
    'Hook wrapper that enforces timeouts and idempotency locks',
    'hooks', array['agnostic'], 'intermediate',
    array['HOK-02','HOK-03'], '1.0.0', true, true),

  ('cmd-commands-linter', (select id from b),
    'Lint .claude/commands/*.md for frontmatter, usage, and name collisions',
    'commands', array['agnostic'], 'beginner',
    array['CMD-01','CMD-02','CMD-03'], '1.0.0', true, true),

  ('mcp-server-down-handler', (select id from b),
    'Health script and fallback rule for MCP servers that time out at startup',
    'mcp', array['agnostic'], 'intermediate',
    array['MCP-03'], '1.0.0', true, true),

  ('rul-rule-examples-lint', (select id from b),
    'Lint .claude/rules/*.md for examples and anti-pattern sections',
    'rules', array['agnostic'], 'beginner',
    array['RUL-02','RUL-07'], '1.0.0', true, true)
on conflict (id) do nothing;

-- ==========================================================================
-- solution_files rows
-- ==========================================================================

-- -------------------------- sec-secret-scan -------------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('sec-secret-scan', '1.0.0', '.claude/hooks/scan_for_secrets.sh',
$rpfile$#!/usr/bin/env bash
# scan_for_secrets.sh
# SessionStart hook. Greps .claude/**/*.md, .claude/**/*.json, and CLAUDE.md
# for plaintext secrets before Claude Code loads the session.
#
# Contract: reads the hook payload from stdin as JSON (real Claude Code hook
# contract — no CLAUDE_* per-call env vars). Uses `jq` to pull `cwd`.
#   Exit 0 -> no secrets found, session continues.
#   Exit 2 -> stderr is shown to the user in the transcript. SessionStart
#             cannot actually block the session on exit 2 per the Claude Code
#             hooks contract; we still return 2 so the transcript marks the
#             hook as failed (red chrome) and a human reviewer notices.
#
# Detects:
#   - sk-[A-Za-z0-9_\-]{20,}      Anthropic / OpenAI-style keys
#   - ghp_[A-Za-z0-9]{36}         GitHub personal access tokens
#   - AKIA[0-9A-Z]{16}            AWS access key IDs
#   - generic token assignments   (api_key|secret|password|token|bearer = "...")
#     — this is what catches plaintext values inside settings.json's `env`
#     block, covering SEC-09.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

# Only act on SessionStart.
if [[ "$event" != "SessionStart" ]]; then
  exit 0
fi

if [[ ! -d "$cwd" ]]; then
  # Nothing to scan; don't block.
  exit 0
fi

# Collect scan targets: .claude/**/*.md, .claude/**/*.json, and CLAUDE.md at
# repo root. Use -print0 / read -d '' so paths with spaces survive.
targets=()
if [[ -d "$cwd/.claude" ]]; then
  while IFS= read -r -d '' f; do
    targets+=("$f")
  done < <(find "$cwd/.claude" -type f \( -name '*.md' -o -name '*.json' \) -print0 2>/dev/null)
fi
if [[ -f "$cwd/CLAUDE.md" ]]; then
  targets+=("$cwd/CLAUDE.md")
fi

if (( ${#targets[@]} == 0 )); then
  exit 0
fi

# Patterns. All are ERE (grep -E). The generic assignment is case-insensitive
# (grep -i); the vendor-prefix patterns are case-sensitive so lowercase "AKIA"
# in prose doesn't trip the AWS rule.
specific_patterns=(
  'sk-[A-Za-z0-9_\-]{20,}'
  'ghp_[A-Za-z0-9]{36}'
  'AKIA[0-9A-Z]{16}'
)
generic_pattern='(api[_-]?key|secret|password|token|bearer)[[:space:]]*[:=][[:space:]]*["'"'"'][A-Za-z0-9_\-/+=]{20,}["'"'"']'

hits=0
for target in "${targets[@]}"; do
  # Vendor-prefix patterns (case-sensitive).
  for pat in "${specific_patterns[@]}"; do
    if matches=$(grep -nE -- "$pat" "$target" 2>/dev/null); then
      while IFS= read -r line; do
        [[ -z "$line" ]] && continue
        echo "${target}:${line}" >&2
        hits=$((hits + 1))
      done <<<"$matches"
    fi
  done
  # Generic assignment (case-insensitive).
  if matches=$(grep -niE -- "$generic_pattern" "$target" 2>/dev/null); then
    while IFS= read -r line; do
      [[ -z "$line" ]] && continue
      echo "${target}:${line}" >&2
      hits=$((hits + 1))
    done <<<"$matches"
  fi
done

if (( hits > 0 )); then
  echo "[scan-for-secrets] $hits plaintext-secret match(es) in .claude/ or CLAUDE.md — rotate and remove before starting a session." >&2
  echo "[scan-for-secrets] move values out of committed files and reference them via \${VAR} in settings.json 'env' block, then export the var in your shell." >&2
  exit 2
fi

exit 0
$rpfile$,
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'),

  ('sec-secret-scan', '1.0.0', '.claude/scripts/scan_for_secrets.sh',
$rpfile$#!/usr/bin/env bash
# scan_for_secrets.sh — standalone CI variant of the SessionStart hook.
# Runs the same scan against .claude/**/*.md, .claude/**/*.json, and
# CLAUDE.md, but is NOT a Claude Code hook (no stdin JSON; exits 1 on a
# match so CI runners treat it as a normal failing step).
#
# Usage:
#   ./.claude/scripts/scan_for_secrets.sh             # scan current repo
#   ./.claude/scripts/scan_for_secrets.sh path/to/dir # scan a specific dir
#
# Exits 1 (not 2) on any match, 0 if clean — so CI runners treat it as a
# normal failing step.

set -euo pipefail

cwd="${1:-$(pwd)}"

if [[ ! -d "$cwd" ]]; then
  echo "[scan-for-secrets] not a directory: $cwd" >&2
  exit 1
fi

targets=()
if [[ -d "$cwd/.claude" ]]; then
  while IFS= read -r -d '' f; do
    targets+=("$f")
  done < <(find "$cwd/.claude" -type f \( -name '*.md' -o -name '*.json' \) -print0 2>/dev/null)
fi
if [[ -f "$cwd/CLAUDE.md" ]]; then
  targets+=("$cwd/CLAUDE.md")
fi

if (( ${#targets[@]} == 0 )); then
  echo "[scan-for-secrets] no .claude/**/*.{md,json} or CLAUDE.md under $cwd — nothing to scan." >&2
  exit 0
fi

specific_patterns=(
  'sk-[A-Za-z0-9_\-]{20,}'
  'ghp_[A-Za-z0-9]{36}'
  'AKIA[0-9A-Z]{16}'
)
generic_pattern='(api[_-]?key|secret|password|token|bearer)[[:space:]]*[:=][[:space:]]*["'"'"'][A-Za-z0-9_\-/+=]{20,}["'"'"']'

hits=0
for target in "${targets[@]}"; do
  for pat in "${specific_patterns[@]}"; do
    if matches=$(grep -nE -- "$pat" "$target" 2>/dev/null); then
      while IFS= read -r line; do
        [[ -z "$line" ]] && continue
        echo "${target}:${line}"
        hits=$((hits + 1))
      done <<<"$matches"
    fi
  done
  if matches=$(grep -niE -- "$generic_pattern" "$target" 2>/dev/null); then
    while IFS= read -r line; do
      [[ -z "$line" ]] && continue
      echo "${target}:${line}"
      hits=$((hits + 1))
    done <<<"$matches"
  fi
done

if (( hits > 0 )); then
  echo "[scan-for-secrets] $hits match(es). Rotate the leaked credentials; reference them via \${VAR} in settings.json 'env' and export from your shell." >&2
  exit 1
fi

echo "[scan-for-secrets] clean: ${#targets[@]} file(s) scanned under $cwd." >&2
exit 0
$rpfile$,
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'),

  ('sec-secret-scan', '1.0.0', '.claude/settings.example.json',
$rpfile${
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
$rpfile$,
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- hok-timeout-wrapper ---------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('hok-timeout-wrapper', '1.0.0', '.claude/hooks/_timeout_wrapper.sh',
$rpfile$#!/usr/bin/env bash
# _timeout_wrapper.sh
# Wraps a Claude Code hook with a hard timeout (coreutils `timeout`) and a
# PID-based lockfile so concurrent session-starts / tool-uses don't race the
# same hook. Users point their settings.json hook command at this wrapper and
# pass the real hook script as argv[1]:
#
#   {
#     "type": "command",
#     "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/_timeout_wrapper.sh \"$CLAUDE_PROJECT_DIR\"/.claude/hooks/your_real_hook.sh"
#   }
#
# Contract:
#   - stdin: the hook payload JSON from Claude Code.
#   - argv[1]: path to the real hook script (required).
#   - argv[2..]: forwarded to the wrapped script.
#   - env RULEPACK_HOOK_TIMEOUT: hard timeout in seconds (default 5).
#   - lockfile: ${TMPDIR:-/tmp}/rulepack-hook-<sha>.lock, keyed on argv[1].
#
# Behaviour:
#   - If another instance holds the lockfile AND its PID is alive, this
#     invocation exits 0 (no-op). PostToolUse / SessionStart are surfaced as
#     "already handled"; we prefer that over blocking the session on a
#     transient race.
#   - If `timeout` fires, the wrapped script is killed. Exit code 124 from
#     `timeout` is remapped to 1 so Claude Code never mistakes a hung hook
#     for an intentional exit-2. (Per /docs/en/hooks 'Exit code 2 behavior
#     per event' table, exit 2 blocks on PreToolUse, UserPromptSubmit,
#     Stop, SubagentStop, PreCompact, Elicitation, PostToolBatch, and
#     several teammate/task/config events; it's ignored on observer-only
#     events like PostToolUse, SessionStart, Notification, etc.)
#   - Otherwise, exits with the wrapped script's own exit code so its
#     event-specific exit-code semantics pass through unchanged.

set -euo pipefail

if (( $# < 1 )); then
  echo "[timeout-wrapper] usage: $0 /path/to/real_hook.sh [args...]" >&2
  exit 1
fi

real_hook="$1"
shift

if [[ ! -x "$real_hook" ]]; then
  echo "[timeout-wrapper] not executable: $real_hook" >&2
  exit 1
fi

timeout_secs="${RULEPACK_HOOK_TIMEOUT:-5}"
# Validate as positive integer.
if ! [[ "$timeout_secs" =~ ^[1-9][0-9]*$ ]]; then
  echo "[timeout-wrapper] RULEPACK_HOOK_TIMEOUT must be a positive integer (seconds); got '$timeout_secs'" >&2
  exit 1
fi

# Lockfile keyed on the absolute hook path so two different hooks don't block
# each other — but two concurrent invocations of the SAME hook do.
hook_abs=$(cd "$(dirname "$real_hook")" && printf '%s/%s' "$(pwd)" "$(basename "$real_hook")")
hash=$(printf '%s' "$hook_abs" | cksum | awk '{print $1}')
lockfile="${TMPDIR:-/tmp}/rulepack-hook-${hash}.lock"

# If the lockfile exists and holds a live PID, short-circuit.
if [[ -f "$lockfile" ]]; then
  other_pid=$(cat "$lockfile" 2>/dev/null || echo "")
  if [[ -n "$other_pid" ]] && kill -0 "$other_pid" 2>/dev/null; then
    echo "[timeout-wrapper] hook already running under pid $other_pid; skipping to avoid race." >&2
    exit 0
  fi
  # Stale lockfile; remove and continue.
  rm -f "$lockfile"
fi

# Write our PID to the lockfile. `set -C` (noclobber) would be stricter but
# a race between two wrappers is acceptable — worst case, the later one
# replaces the earlier one and both run; Claude Code retries the bad one.
echo "$$" > "$lockfile"
trap 'rm -f "$lockfile"' EXIT

# Forward stdin (the hook JSON payload) to the wrapped script through
# `timeout`. Exit codes we can see:
#   124        -> wrapped command killed for exceeding the deadline
#                 (timeout without --preserve-status).
#   137 / 143  -> wrapped command killed by SIGKILL / SIGTERM
#                 (128 + 9, 128 + 15). With --preserve-status these
#                 are what `timeout` itself re-raises as.
# Everything else is the wrapped command's own exit code.
rc=0
timeout --preserve-status "${timeout_secs}s" "$real_hook" "$@" || rc=$?

case "$rc" in
  0)
    exit 0
    ;;
  124|137|143)
    echo "[timeout-wrapper] $real_hook exceeded ${timeout_secs}s; killed." >&2
    # Demote to 1 so Claude Code doesn't treat this as an intentional
    # exit-2 block.
    exit 1
    ;;
  *)
    # Preserve the wrapped script's exit code (including 2 for blocking).
    exit "$rc"
    ;;
esac
$rpfile$,
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb'),

  ('hok-timeout-wrapper', '1.0.0', '.claude/hooks/example_wrapped_hook.sh',
$rpfile$#!/usr/bin/env bash
# example_wrapped_hook.sh
# Toy hook showing how to write something the _timeout_wrapper.sh can wrap.
# Real hooks do real work; this one just reads the payload, logs one line,
# and exits 0.

set -euo pipefail

input=$(cat)
event=$(jq -r '.hook_event_name // "unknown"' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

echo "[example-wrapped-hook] event=$event cwd=$cwd" >&2

# Simulate some work. The wrapper's default RULEPACK_HOOK_TIMEOUT=5 will
# comfortably cover a 0.1s sleep; bump it to 10 if you know a specific hook
# needs longer.
sleep 0.1

exit 0
$rpfile$,
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- cmd-commands-linter ---------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('cmd-commands-linter', '1.0.0', '.claude/scripts/lint_commands.sh',
$rpfile$#!/usr/bin/env bash
# lint_commands.sh
# Standalone linter for .claude/commands/*.md. Not a hook.
# Checks:
#   CMD-01: YAML frontmatter contains a non-empty `description:` line.
#   CMD-02: file has at least one `## Arguments` / `## Usage` / `## Examples`
#           section AND at least one fenced code block (``` or ~~~) anywhere
#           in the file.
#   CMD-03: filename (basename without .md) does NOT collide with a Claude
#           Code built-in slash command.
#
# Usage:
#   ./.claude/scripts/lint_commands.sh                       # scan repo
#   ./.claude/scripts/lint_commands.sh path/to/command.md    # specific files
#
# Exits 1 if any violation is found, 0 if clean.

set -euo pipefail

# Built-in slash commands, verified 2026-04-25 against:
# https://code.claude.com/docs/en/commands
# Keep this list short and high-signal — single memorable words that a
# custom command is likely to stomp on. We deliberately skip rarer shipped
# commands like /autofix-pr, /setup-bedrock, /setup-vertex, /team-onboarding,
# /install-github-app, /install-slack-app: nobody's going to name a custom
# command that. The `install` slug is NOT on this list — plain `install`
# is not a stock command on its own (only the hyphenated github-app and
# slack-app variants ship, and those are niche).
builtins=(
  add-dir agents batch branch btw chrome clear color compact config context
  copy cost debug desktop diff doctor effort exit export fast feedback
  focus fork heapdump help hooks ide init insights keybindings login
  logout loop mcp memory mobile model new passes permissions plan plugin
  powerup privacy-settings quit recap release-notes reload-plugins rename
  reset resume review rewind routines sandbox schedule security-review
  settings skills stats status statusline stickers tasks theme tui upgrade
  usage voice
)

# Accept an optional list of file arguments; otherwise auto-discover.
targets=()
if (( $# > 0 )); then
  for arg in "$@"; do
    targets+=("$arg")
  done
else
  if [[ -d .claude/commands ]]; then
    while IFS= read -r -d '' f; do
      targets+=("$f")
    done < <(find .claude/commands -maxdepth 2 -type f -name '*.md' -print0 2>/dev/null)
  fi
fi

if (( ${#targets[@]} == 0 )); then
  echo "[lint-commands] no .claude/commands/*.md files found." >&2
  exit 0
fi

total_violations=0

for target in "${targets[@]}"; do
  if [[ ! -f "$target" ]]; then
    echo "[lint-commands] skip: $target (not a file)" >&2
    continue
  fi

  # ----- CMD-01: frontmatter description ------------------------------------
  # Extract the frontmatter block (first --- to next ---), then grep for
  # a non-empty description line. Frontmatter at the VERY top of the file;
  # a missing opener means zero frontmatter.
  has_fm=0
  desc_ok=0
  if head -n1 "$target" | grep -qxE -- '---'; then
    has_fm=1
    # Slurp through the closing fence. awk is most portable.
    fm=$(awk '
      NR == 1 && /^---$/ { seen_open=1; next }
      seen_open && /^---$/ { exit }
      seen_open { print }
    ' "$target")
    if grep -qE '^description:[[:space:]]*[^[:space:]]' <<<"$fm"; then
      desc_ok=1
    fi
  fi
  if (( has_fm == 0 )) || (( desc_ok == 0 )); then
    echo "$target:1: CMD-01 missing or empty 'description:' in YAML frontmatter"
    total_violations=$((total_violations + 1))
  fi

  # ----- CMD-02: usage section + fenced code block --------------------------
  has_section=0
  if grep -qE '^##+[[:space:]]+(Arguments|Usage|Examples?)\b' "$target"; then
    has_section=1
  fi
  has_fence=0
  if grep -qE '^(\`\`\`|~~~)' "$target"; then
    has_fence=1
  fi
  if (( has_section == 0 )) || (( has_fence == 0 )); then
    echo "$target:1: CMD-02 missing '## Arguments' / '## Usage' / '## Examples' section with an example code block"
    total_violations=$((total_violations + 1))
  fi

  # ----- CMD-03: name collision with built-in -------------------------------
  slug=$(basename "$target" .md)
  slug_lower=$(printf '%s' "$slug" | tr '[:upper:]' '[:lower:]')
  for builtin in "${builtins[@]}"; do
    if [[ "$slug_lower" == "$builtin" ]]; then
      echo "$target:1: CMD-03 command slug '$slug' collides with built-in '/$builtin' — rename"
      total_violations=$((total_violations + 1))
      break
    fi
  done
done

if (( total_violations > 0 )); then
  echo "[lint-commands] $total_violations violation(s) across ${#targets[@]} file(s)." >&2
  exit 1
fi

echo "[lint-commands] clean: ${#targets[@]} file(s)." >&2
exit 0
$rpfile$,
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc'),

  ('cmd-commands-linter', '1.0.0', '.claude/commands/good-example.md',
$rpfile$---
description: Reference command that passes lint_commands.sh — copy this shape for new commands.
---

A minimal custom slash command that passes every check in
`lint_commands.sh`: it has a non-empty `description:` in YAML frontmatter
(CMD-01), an `## Arguments` section with a fenced example (CMD-02), and a
non-colliding filename (CMD-03 — `good-example` is not a Claude Code
built-in).

## What it does

Prints a one-line summary of the current git branch and the working tree
status. That's it. The purpose is to demonstrate the command-file shape,
not to be useful.

## Arguments

This command takes no arguments.

```text
/good-example
```

If you wanted to accept arguments, you'd document them here — slash
commands receive the rest of the user's line as `$ARGUMENTS` when they
run, so a usage line like `/good-example <focus>` would expand to
`$ARGUMENTS = "<focus>"`.

## Steps

1. Run `git branch --show-current`.
2. Run `git status --short`.
3. Reply with a one-liner: "on `<branch>`, <N> tracked changes, <M>
   untracked."

## Notes

- Keep command files short. One task per command; split if you find
  yourself adding a second unrelated section.
- The filename is the command slug. `good-example.md` becomes
  `/good-example`. Avoid single-word names that collide with Claude Code
  built-ins (`/help`, `/clear`, `/model`, etc.) — the linter flags those.
$rpfile$,
    'cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- mcp-server-down-handler -----------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('mcp-server-down-handler', '1.0.0', '.claude/scripts/check_mcp_health.sh',
$rpfile$#!/usr/bin/env bash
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
$rpfile$,
    'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd'),

  ('mcp-server-down-handler', '1.0.0', '.claude/rules/mcp-fallback.md',
$rpfile$# MCP fallback — what to do when a server is down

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
field either. If someone tells you to set one, they're confusing Claude Code
with another MCP client.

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
$rpfile$,
    'dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- rul-rule-examples-lint ------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('rul-rule-examples-lint', '1.0.0', '.claude/scripts/lint_rule_examples.sh',
$rpfile$#!/usr/bin/env bash
# lint_rule_examples.sh
# Standalone linter for .claude/rules/*.md. Not a hook.
# Checks:
#   RUL-02: file has at least one concrete example. Any of these counts:
#           a fenced code block (``` or ~~~), an `## Example` or
#           `### Example` section, or an `## Examples` / `### Examples`
#           section.
#   RUL-07: file has at least one anti-pattern section. Any of these
#           headings counts: `## Anti-pattern(s)`, `## Avoid`, `## Don't`,
#           `## Bad`. Case-insensitive on the slug, flexible on the
#           heading level (## or ###).
#
# Usage:
#   ./.claude/scripts/lint_rule_examples.sh                    # scan repo
#   ./.claude/scripts/lint_rule_examples.sh path/to/rule.md    # specific files
#
# Exits 1 if any violation is found, 0 if clean.

set -euo pipefail

targets=()
if (( $# > 0 )); then
  for arg in "$@"; do
    targets+=("$arg")
  done
else
  if [[ -d .claude/rules ]]; then
    while IFS= read -r -d '' f; do
      targets+=("$f")
    done < <(find .claude/rules -maxdepth 2 -type f -name '*.md' -print0 2>/dev/null)
  fi
fi

if (( ${#targets[@]} == 0 )); then
  echo "[lint-rule-examples] no .claude/rules/*.md files found." >&2
  exit 0
fi

# Heading patterns. We accept ## or ### for flexibility; deeper nesting is
# vanishingly rare for these sections.
example_heading='^##+[[:space:]]+Examples?\b'
antipattern_heading='^##+[[:space:]]+(Anti-?patterns?|Avoid|Don'"'"'?t|Bad)\b'
fence_pattern='^(```|~~~)'

total_violations=0

for target in "${targets[@]}"; do
  if [[ ! -f "$target" ]]; then
    echo "[lint-rule-examples] skip: $target (not a file)" >&2
    continue
  fi

  has_example=0
  if grep -qE "$fence_pattern" "$target"; then
    has_example=1
  elif grep -qiE "$example_heading" "$target"; then
    has_example=1
  fi
  if (( has_example == 0 )); then
    echo "$target:1: RUL-02 no concrete example (needs a fenced code block or an '## Example'/'## Examples' section)"
    total_violations=$((total_violations + 1))
  fi

  has_antipattern=0
  if grep -qiE "$antipattern_heading" "$target"; then
    has_antipattern=1
  fi
  if (( has_antipattern == 0 )); then
    echo "$target:1: RUL-07 no anti-pattern section (needs ## Anti-pattern, ## Anti-patterns, ## Avoid, ## Dont, or ## Bad heading)"
    total_violations=$((total_violations + 1))
  fi
done

if (( total_violations > 0 )); then
  echo "[lint-rule-examples] $total_violations violation(s) across ${#targets[@]} file(s)." >&2
  exit 1
fi

echo "[lint-rule-examples] clean: ${#targets[@]} file(s)." >&2
exit 0
$rpfile$,
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee'),

  ('rul-rule-examples-lint', '1.0.0', '.claude/rules/example-well-exampled-rule.md',
$rpfile$# Example rule — passes lint_rule_examples.sh

This file is a reference rule that passes both checks in
`lint_rule_examples.sh`: it contains a fenced code block (RUL-02) and an
`## Anti-patterns` section (RUL-07). Copy its shape when you add new
rules.

## The rule

When writing a rule, include at least one concrete example and one
anti-pattern. Rules without examples get interpreted freely; rules
without anti-patterns fail to warn against the common wrong answer.

## Why

- Examples collapse ambiguity. "Use imperative voice" is vague until you
  see "Run the formatter." vs. "You should probably run the formatter."
- Anti-patterns are the sharpest form of an example. They tell the
  reader what to notice and reject.

## Example

Good — imperative voice with a concrete command:

```bash
./scripts/format.sh
```

Bad — hedged voice that dodges the point:

```text
You may want to try running the formatter when possible.
```

The difference is the same rule, told two ways. Showing both forms is
usually more useful than a single "good" example.

## Anti-patterns

- Writing a rule with only prose and no examples. The reader will guess.
- Writing examples that only show the happy path. Edge cases are where
  the rule earns its keep; the anti-pattern section is where you force
  yourself to think about them.
- Mixing the anti-pattern into the main body as a parenthetical. Make
  it its own section with a findable heading.

## Notes

The linter accepts `## Example`, `## Examples`, `### Example`, or any
fenced code block (``` or ~~~) for RUL-02. For RUL-07 it accepts
`## Anti-pattern`, `## Anti-patterns`, `## Avoid`, `## Don't`, or
`## Bad` — pick whichever reads best for the rule at hand.
$rpfile$,
    'eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee')
on conflict (solution_id, version, path) do nothing;
