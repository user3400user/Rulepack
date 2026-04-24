-- Seed the first batch of five bundled solutions. Metadata goes into `solutions`
-- and each bundled file's content is inlined into `solution_files` via dollar-
-- quoted strings so we don't have to escape the script bodies.
--
-- Batch 1:
--   sec-pretool-bash-guard       (security / intermediate)
--   mem-claude-md-skeleton       (memory / beginner)
--   cmd-decision-log             (commands / beginner)
--   hok-stop-audit-trail         (hooks / beginner)
--   mcp-doctor                   (mcp / intermediate)
--
-- Checksums are seed-time placeholders (64-char hex). The real checksum_sha256
-- is recomputed server-side when files are (re)published.

-- ==========================================================================
-- solutions rows
-- ==========================================================================
with b as (select id from brands where slug = 'rulepack')
insert into solutions (id, brand_id, title, category, stack_tags, skill_level, addresses_checks, current_version, is_pro_only, is_active)
values
  ('sec-pretool-bash-guard', (select id from b),
    'PreToolUse Bash guard for destructive commands',
    'security', array['agnostic'], 'intermediate',
    array['SEC-02','SEC-07'], '1.0.0', true, true),

  ('mem-claude-md-skeleton', (select id from b),
    'Opinionated CLAUDE.md + Learned-Mistakes discipline',
    'memory', array['agnostic'], 'beginner',
    array['MEM-01','MEM-02'], '1.0.0', true, true),

  ('cmd-decision-log', (select id from b),
    '/decision-log slash command for ADR-style notes',
    'commands', array['agnostic'], 'beginner',
    array['CMD-04'], '1.0.0', true, true),

  ('hok-stop-audit-trail', (select id from b),
    'Stop hook that appends a JSONL audit line per turn',
    'hooks', array['agnostic'], 'beginner',
    array['HOK-04'], '1.0.0', true, true),

  ('mcp-doctor', (select id from b),
    '/mcp-doctor slash command for MCP config triage',
    'mcp', array['agnostic'], 'intermediate',
    array['MCP-02'], '1.0.0', true, true)
on conflict (id) do nothing;

-- ==========================================================================
-- solution_files rows
-- ==========================================================================

-- -------------------------- sec-pretool-bash-guard ------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('sec-pretool-bash-guard', '1.0.0', '.claude/hooks/pre_tool_use_bash_guard.sh',
$rpfile$#!/usr/bin/env bash
# pre_tool_use_bash_guard.sh
# PreToolUse(Bash) hook. Blocks destructive commands before they run.
# Contract: receives a JSON payload on stdin (Claude Code real hook contract).
# Exit 0  -> allow the tool call.
# Exit 2  -> block the tool call and surface the stderr message to the agent.
# Any other non-zero -> block with a generic error.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
tool_name=$(jq -r '.tool_name // ""' <<<"$input")

# Only act on Bash PreToolUse events. Matcher in settings.json should already narrow,
# but we defend in depth in case the hook is re-wired.
if [[ "$event" != "PreToolUse" || "$tool_name" != "Bash" ]]; then
  exit 0
fi

command=$(jq -r '.tool_input.command // ""' <<<"$input")

if [[ -z "$command" ]]; then
  exit 0
fi

reason=""

# 1) `rm -rf` with a variable path (anything that isn't a literal absolute path we trust).
# We block all `rm -rf` unless the path is a fixed, absolute directory inside the cwd.
if [[ "$command" =~ (^|[^a-zA-Z0-9_])rm[[:space:]]+(-[rRfF]+[[:space:]]+|-[rRfF]+$) ]]; then
  # If the arg is a variable ($VAR, ${VAR}, `...`, $(...)) block.
  if [[ "$command" =~ rm[[:space:]]+-[rRfF]+[[:space:]]+(\$|\`|\~) ]]; then
    reason="Blocked: 'rm -rf' with variable/expanded path. Use a literal absolute path."
  fi
  # Root or home wipe attempts
  if [[ "$command" =~ rm[[:space:]]+-[rRfF]+[[:space:]]+(/|/\*|\~|\~/|\$HOME) ]]; then
    reason="Blocked: 'rm -rf' targeting root/home. Refuse destructive wipe."
  fi
fi

# 2) curl|sh or curl|bash (remote code execution pattern)
if [[ "$command" =~ (curl|wget)[[:space:]].*\|[[:space:]]*(ba)?sh([[:space:]]|$) ]]; then
  reason="Blocked: piping network fetch into a shell. Save to a file and inspect first."
fi

# 3) sudo (any usage)
if [[ "$command" =~ (^|[^a-zA-Z0-9_])sudo([[:space:]]|$) ]]; then
  reason="Blocked: 'sudo' is not allowed from agent tool calls. Run it yourself if needed."
fi

# 4) chmod 777
if [[ "$command" =~ chmod[[:space:]]+(-[a-zA-Z]+[[:space:]]+)?7{3}([[:space:]]|$) ]]; then
  reason="Blocked: 'chmod 777' grants world-write. Use 0644/0755 or narrower."
fi

if [[ -n "$reason" ]]; then
  echo "[pre_tool_use_bash_guard] $reason" >&2
  exit 2
fi

exit 0
$rpfile$,
    '1111111111111111111111111111111111111111111111111111111111111111')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- mem-claude-md-skeleton ------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('mem-claude-md-skeleton', '1.0.0', 'CLAUDE.md',
$rpfile$# <project-name>

One-line elevator pitch. Replace this with what the project actually does.

## Stack

- Language / runtime:
- Framework:
- Database:
- Infra:
- Test:

(Trim aggressively. If Claude can't figure out a dep from reading a file, note it here. Otherwise skip.)

## Project structure

```
apps/       — deployables
packages/   — libraries
scripts/    — one-offs, ops
docs/       — ADRs, runbooks, specs
```

Use the real top-level layout; the tree above is a placeholder.

## Rules (auto-loaded from `.claude/rules/`)

- `memory-discipline.md` — Learned Mistakes cap + pruning protocol
- (add more as you create them)

## Commands

```bash
# build / test / run — whatever you use every day
pnpm build
pnpm test
```

## Current state

Describe the active branch / next milestone / blocker in <5 lines. Nothing
philosophical. Operational only.

## Learned Mistakes

Append-only log, capped at 30 entries. Oldest non-critical entries are
pruned in the same turn that adds a 31st. Format:

`- [YYYY-MM-DD] CONTEXT: problem → fix`

Examples (delete after you have real ones):

- [2026-04-25] TESTS: `pytest` hangs when fixture leaks a DB conn → add `autouse` cleanup fixture.
- [2026-04-25] BUILD: `pnpm install` fails offline because a postinstall hits the network → pin `--offline` in CI.

<!-- LEARNED_MISTAKES_CAP=30 -->
$rpfile$,
    '2222222222222222222222222222222222222222222222222222222222222222'),

  ('mem-claude-md-skeleton', '1.0.0', '.claude/rules/memory-discipline.md',
$rpfile$# Memory discipline

CLAUDE.md is the project's operational memory. Treat it like a log, not a wiki.

## Learned Mistakes

- Cap: **30 entries** total.
- Format: `- [YYYY-MM-DD] CONTEXT: problem → fix`
- One line per entry. If a lesson needs a paragraph, it belongs in a doc or ADR,
  not here.
- Append-only during the session. At session end, if the count exceeds 30,
  prune the **oldest non-critical** entries first — critical entries are ones
  whose fix is not yet merged, or whose problem has recurred.

## What counts as a Learned Mistake

- Non-obvious fix (you'd get it wrong again without a note).
- Tool / framework footgun that bit you.
- A library's behaviour that contradicts its docs.
- A naming or ordering constraint in the codebase that isn't encoded in types.

What does NOT count:

- "Remember to run the tests." That's a slash command or a hook, not a memory.
- A one-time bug that can't recur.
- Praise, TODOs, or roadmap items. Those go in an issue tracker.

## Other memory rules

- Never delete a Learned Mistake during active work. Only prune at session end.
- Keep CLAUDE.md under ~250 lines. If it's longer, split sub-topics into
  `.claude/rules/*.md` and index them from CLAUDE.md.
- Do not paste stack traces, secrets, or large code blocks into CLAUDE.md.
  Link out or extract the lesson.
$rpfile$,
    '3333333333333333333333333333333333333333333333333333333333333333'),

  ('mem-claude-md-skeleton', '1.0.0', '.claude/hooks/session_end_check_learned_mistakes.sh',
$rpfile$#!/usr/bin/env bash
# session_end_check_learned_mistakes.sh
# SessionEnd / Stop hook. Counts Learned Mistakes entries and warns if the
# 30-entry cap is exceeded so the user prunes before archiving.
#
# Contract: reads JSON payload from stdin. Non-zero exit is tolerated but
# does not block the session from ending.

set -euo pipefail

input=$(cat)
event=$(jq -r '.hook_event_name // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

# Run on Stop or SessionEnd; skip anything else.
case "$event" in
  Stop|SessionEnd) ;;
  *) exit 0 ;;
esac

claude_md="$cwd/CLAUDE.md"
if [[ ! -f "$claude_md" ]]; then
  exit 0
fi

# Count lines under "## Learned Mistakes" that look like entries: "- [DATE] ..."
count=$(awk '
  /^## Learned Mistakes[[:space:]]*$/ { in_block=1; next }
  in_block && /^## / { in_block=0 }
  in_block && /^- \[[0-9]{4}-[0-9]{2}-[0-9]{2}\]/ { n++ }
  END { print n+0 }
' "$claude_md")

cap=30
if (( count > cap )); then
  echo "[memory-discipline] Learned Mistakes: $count entries (cap $cap). Prune oldest non-critical entries before archiving." >&2
fi

exit 0
$rpfile$,
    '4444444444444444444444444444444444444444444444444444444444444444')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- cmd-decision-log ------------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('cmd-decision-log', '1.0.0', '.claude/commands/decision-log.md',
$rpfile$---
description: Capture an architecture or product decision as an ADR in docs/decisions/
---

You are about to write an Architecture Decision Record. Follow the template
and be concrete — ADRs that waffle are useless a year later.

## Steps

1. Figure out the next ADR number by listing `docs/decisions/` and picking
   `max(existing) + 1`, zero-padded to four digits. If the directory is empty
   or missing, start at `0001`.
2. Derive a slug from the decision title: lowercase, hyphenated, ASCII only.
3. Create `docs/decisions/<NNNN>-<slug>.md`. If `docs/decisions/_template.md`
   exists, copy its body as the starting point; otherwise, use the template
   inlined below.
4. Fill in every field. If a field genuinely doesn't apply, write
   `n/a — <reason>`, never leave it blank.
5. Reply with the file path and a two-line summary. Do not paraphrase the
   decision back at the user — they just wrote it.

## Template (used if `_template.md` is missing)

```markdown
---
id: <NNNN>
title: <short title>
status: proposed       # proposed | accepted | rejected | superseded | deprecated
date: <YYYY-MM-DD>
deciders:
  - <name or role>
supersedes: []
superseded_by: []
tags: []
---

# <NNNN> — <title>

## Context
What is the issue that motivates this decision? State the problem, the forces
at play, and the constraints. 3–8 sentences.

## Decision
What is the change that we're making? One paragraph, active voice.

## Alternatives considered
- **<Option A>** — why rejected.
- **<Option B>** — why rejected.

## Consequences
Positive, negative, and neutral outcomes that follow from the decision.
List the ones that will bite us in 6+ months if we forget them.

## References
- Links to docs, PRs, or discussions.
```

## Writing rules

- The decision section is the point of the document. It should survive after
  everything else gets out of date.
- "Consequences" is where ADRs earn their keep — list the trade-offs we're
  signing up for, not only the wins.
- Status `proposed` is fine. Don't force `accepted` if the team hasn't agreed.
$rpfile$,
    '5555555555555555555555555555555555555555555555555555555555555555'),

  ('cmd-decision-log', '1.0.0', 'docs/decisions/_template.md',
$rpfile$---
id: 0000
title: <short title>
status: proposed
date: YYYY-MM-DD
deciders:
  - <name or role>
supersedes: []
superseded_by: []
tags: []
---

# 0000 — <title>

## Context

What is the issue that motivates this decision? State the problem, the forces
at play, and the constraints. Three to eight sentences. Avoid marketing.

## Decision

What is the change that we're making? One paragraph, active voice, no hedging.

## Alternatives considered

- **<Option A>** — why it was rejected.
- **<Option B>** — why it was rejected.

## Consequences

Positive, negative, and neutral outcomes that follow from the decision. List
the ones that will bite us in six or more months if we forget them. Future
readers should be able to decide whether to revisit this ADR based on this
section alone.

## References

- Links to docs, pull requests, RFCs, or discussion threads.
$rpfile$,
    '6666666666666666666666666666666666666666666666666666666666666666')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- hok-stop-audit-trail --------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('hok-stop-audit-trail', '1.0.0', '.claude/hooks/stop_audit_trail.sh',
$rpfile$#!/usr/bin/env bash
# stop_audit_trail.sh
# Stop hook. Appends one JSONL line per turn to .claude/audit.jsonl.
# Contract: reads the hook payload from stdin as JSON.
# Exits 0 on success. Failures are logged to stderr but do not block Stop.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
if [[ "$event" != "Stop" ]]; then
  exit 0
fi

session_id=$(jq -r '.session_id // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

ts=$(date -u +%Y-%m-%dT%H:%M:%SZ)

# Git branch + files-changed. Both are best-effort — if cwd isn't a git repo,
# emit a line with nulls rather than crashing.
branch="null"
files_json="[]"
if git -C "$cwd" rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  branch=$(git -C "$cwd" rev-parse --abbrev-ref HEAD 2>/dev/null || echo "detached")
  # Files changed vs HEAD — staged + unstaged + untracked (short form).
  files_json=$(git -C "$cwd" status --porcelain=v1 2>/dev/null \
    | awk '{ $1=""; sub(/^ +/, ""); print }' \
    | jq -R . | jq -sc .)
fi

log_dir="$cwd/.claude"
mkdir -p "$log_dir"
log_file="$log_dir/audit.jsonl"

jq -cn \
  --arg ts "$ts" \
  --arg session_id "$session_id" \
  --arg branch "$branch" \
  --argjson files "$files_json" \
  '{ts: $ts, session_id: $session_id, branch: $branch, files_changed: $files}' \
  >> "$log_file"

exit 0
$rpfile$,
    '7777777777777777777777777777777777777777777777777777777777777777')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- mcp-doctor ------------------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('mcp-doctor', '1.0.0', '.claude/commands/mcp-doctor.md',
$rpfile$---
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
$rpfile$,
    '8888888888888888888888888888888888888888888888888888888888888888'),

  ('mcp-doctor', '1.0.0', '.claude/scripts/mcp_doctor.sh',
$rpfile$#!/usr/bin/env bash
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
$rpfile$,
    '9999999999999999999999999999999999999999999999999999999999999999')
on conflict (solution_id, version, path) do nothing;
