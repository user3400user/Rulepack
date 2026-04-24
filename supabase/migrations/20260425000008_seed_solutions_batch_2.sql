-- Seed the second batch of bundled solutions. Metadata goes into `solutions`
-- and each bundled file's content is inlined into `solution_files` via dollar-
-- quoted strings so we don't have to escape the script bodies.
--
-- Batch 2:
--   set-settings-validator        (settings / beginner)
--   set-env-var-doctor            (settings / intermediate)
--   ap-parallel-agent-playbook    (anti_patterns / beginner)
--   ap-model-routing-rule         (anti_patterns / intermediate)
--   rul-rules-style-lint          (rules / beginner)
--
-- Checksums are seed-time placeholders (64-char hex). The real checksum_sha256
-- is recomputed server-side when files are (re)published.

-- ==========================================================================
-- solutions rows
-- ==========================================================================
with b as (select id from brands where slug = 'rulepack')
insert into solutions (id, brand_id, title, category, stack_tags, skill_level, addresses_checks, current_version, is_pro_only, is_active)
values
  ('set-settings-validator', (select id from b),
    'SessionStart hook that validates .claude/settings.json',
    'settings', array['agnostic'], 'beginner',
    array['SET-01','SET-02'], '1.0.1', true, true),

  ('set-env-var-doctor', (select id from b),
    '/env-doctor slash command and hook for settings env-var references',
    'settings', array['agnostic'], 'intermediate',
    array['SET-03'], '1.0.0', true, true),

  ('ap-parallel-agent-playbook', (select id from b),
    'Parallel sub-agent playbook rule and /parallel slash command',
    'anti_patterns', array['agnostic'], 'beginner',
    array['AP-02'], '1.0.0', true, true),

  ('ap-model-routing-rule', (select id from b),
    'Model routing rule (Opus/Sonnet/Haiku) and /model-check command',
    'anti_patterns', array['agnostic'], 'intermediate',
    array['AP-03'], '1.0.0', true, true),

  ('rul-rules-style-lint', (select id from b),
    'PostToolUse(Edit) linter for .claude/rules/*.md length and weak language',
    'rules', array['agnostic'], 'beginner',
    array['RUL-01','RUL-05'], '1.0.0', true, true)
on conflict (id) do nothing;

-- ==========================================================================
-- solution_files rows
-- ==========================================================================

-- -------------------------- set-settings-validator ------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('set-settings-validator', '1.0.1', '.claude/hooks/validate_settings.sh',
$rpfile$#!/usr/bin/env bash
# validate_settings.sh
# SessionStart hook. Validates that `.claude/settings.json` parses as JSON and
# that every top-level key is in a documented allowlist.
#
# Contract: reads the hook payload from stdin as JSON (real Claude Code hook
# contract — no CLAUDE_* per-call env vars).
# Exit 0  -> ok, continue session start.
# Exit 2  -> blocking: Claude Code surfaces the stderr reason to the user.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

# Only act on SessionStart. If the hook gets wired to something else, no-op.
if [[ "$event" != "SessionStart" ]]; then
  exit 0
fi

settings="$cwd/.claude/settings.json"

# Missing settings.json is fine — Claude Code has sane defaults.
if [[ ! -f "$settings" ]]; then
  exit 0
fi

# 1) JSON parse check.
if ! jq -e . "$settings" >/dev/null 2>&1; then
  echo "[validate-settings] $settings does not parse as JSON. Run: jq . $settings" >&2
  exit 2
fi

# 2) Top-level key allowlist.
# Primary source: https://code.claude.com/docs/en/settings — "Available settings" table.
# Some keys live on feature pages instead of the monolithic settings table:
#   - autoMemoryEnabled, claudeMdExcludes, autoMemoryDirectory → /docs/en/memory
# When adding a key, cite the exact doc URL in the PR so future maintainers can
# re-verify. Unknown keys are blocked because Claude Code silently ignores
# misspelled keys and users assume they took effect.
known_keys=(
  agent
  allowedChannelPlugins
  allowedHttpHookUrls
  allowedMcpServers
  allowManagedHooksOnly
  allowManagedMcpServersOnly
  allowManagedPermissionRulesOnly
  alwaysThinkingEnabled
  apiKeyHelper
  attribution
  autoMemoryDirectory
  autoMemoryEnabled
  autoMode
  autoUpdatesChannel
  availableModels
  awaySummaryEnabled
  awsAuthRefresh
  awsCredentialExport
  blockedMarketplaces
  channelsEnabled
  claudeMdExcludes
  cleanupPeriodDays
  companyAnnouncements
  defaultShell
  deniedMcpServers
  disableAllHooks
  disableAutoMode
  disableDeepLinkRegistration
  disabledMcpjsonServers
  disableSkillShellExecution
  effortLevel
  enableAllProjectMcpServers
  enabledMcpjsonServers
  enabledPlugins
  env
  extraKnownMarketplaces
  fastModePerSessionOptIn
  feedbackSurveyRate
  fileSuggestion
  forceLoginMethod
  forceLoginOrgUUID
  forceRemoteSettingsRefresh
  hooks
  httpHookAllowedEnvVars
  includeCoAuthoredBy
  includeGitInstructions
  language
  minimumVersion
  model
  modelOverrides
  otelHeadersHelper
  outputStyle
  permissions
  plansDirectory
  pluginTrustMessage
  prefersReducedMotion
  respectGitignore
  sandbox
  showClearContextOnPlanAccept
  showThinkingSummaries
  skipWebFetchPreflight
  spinnerTipsEnabled
  spinnerTipsOverride
  spinnerVerbs
  sshConfigs
  statusLine
  strictKnownMarketplaces
  tui
  useAutoModeDuringPlan
  viewMode
  voice
  voiceEnabled
  wslInheritsWindowsSettings
  worktree
)

# Collect top-level keys from settings.json.
actual_keys=$(jq -r 'keys[]' "$settings")

# Build a newline-separated known list for grep -F -x matching.
known_list=$(printf '%s\n' "${known_keys[@]}")

unknown=""
while IFS= read -r key; do
  [[ -z "$key" ]] && continue
  if ! grep -Fxq -- "$key" <<<"$known_list"; then
    unknown+="$key "
  fi
done <<<"$actual_keys"

if [[ -n "${unknown// /}" ]]; then
  echo "[validate-settings] unknown top-level keys in $settings: ${unknown% }" >&2
  echo "[validate-settings] Claude Code silently ignores unknown keys. Typo? See https://code.claude.com/docs/en/settings" >&2
  exit 2
fi

exit 0
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000'),

  ('set-settings-validator', '1.0.1', '.claude/settings.example.json',
$rpfile${
  "permissions": {
    "allow": [],
    "ask": [],
    "deny": [],
    "defaultMode": "default"
  },
  "env": {
    "CLAUDE_CODE_ENABLE_TELEMETRY": "0"
  },
  "outputStyle": "default",
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          { "type": "command", "command": ".claude/hooks/validate_settings.sh" }
        ]
      }
    ]
  }
}
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- set-env-var-doctor ----------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('set-env-var-doctor', '1.0.0', '.claude/hooks/check_env_refs.sh',
$rpfile$#!/usr/bin/env bash
# check_env_refs.sh
# Scans .claude/settings.json for ${VAR} references and warns about any that
# aren't defined in the current shell or in a repo-root .env file.
#
# Contract: reads the hook payload from stdin as JSON (real Claude Code hook
# contract — no CLAUDE_* per-call env vars). Safe to invoke directly too; the
# `cwd` defaults to `.` when stdin isn't a hook payload.
#
# Exit 0 by default — this is a "warn but don't block" doctor. If you want it
# to gate SessionStart, set RULEPACK_ENV_DOCTOR_STRICT=1 and the script will
# exit 2 when any reference is unresolved.

set -euo pipefail

# Be tolerant of direct invocation: if stdin is a TTY, there's no hook payload.
input=""
if [[ ! -t 0 ]]; then
  input=$(cat)
fi

cwd="."
if [[ -n "$input" ]]; then
  cwd=$(jq -r '.cwd // "."' <<<"$input" 2>/dev/null || echo ".")
fi

settings="$cwd/.claude/settings.json"
if [[ ! -f "$settings" ]]; then
  echo "[env-doctor] no $settings; nothing to check." >&2
  exit 0
fi

if ! jq -e . "$settings" >/dev/null 2>&1; then
  echo "[env-doctor] $settings is not valid JSON; run validate_settings.sh first." >&2
  exit 0
fi

# Pull every string value under top-level .env and under .hooks.*.env (hook
# entries also accept an env block).
refs=$(jq -r '
  [
    (.env // {} | to_entries[] | .value),
    (.hooks // {} | to_entries[] | .value[]? | .env // {} | to_entries[] | .value),
    (.hooks // {} | to_entries[] | .value[]? | .hooks[]? | .env // {} | to_entries[] | .value)
  ]
  | map(select(type == "string"))
  | .[]
' "$settings" 2>/dev/null || true)

# Extract ${VAR} names. Accept $VAR too but prefer ${VAR} which is what most
# configs use. Names are POSIX: [A-Za-z_][A-Za-z0-9_]*.
vars=$(printf '%s\n' "$refs" \
  | grep -oE '\$\{[A-Za-z_][A-Za-z0-9_]*\}|\$[A-Za-z_][A-Za-z0-9_]*' \
  | sed -E 's/^\$\{?//; s/\}$//' \
  | sort -u)

if [[ -z "$vars" ]]; then
  echo "[env-doctor] no \${VAR} references found in env/hooks.*.env blocks — nothing to check." >&2
  exit 0
fi

# Load .env at repo root, if present, into a keyset.
env_file="$cwd/.env"
defined_in_dotenv=""
if [[ -f "$env_file" ]]; then
  defined_in_dotenv=$(grep -E '^[[:space:]]*[A-Za-z_][A-Za-z0-9_]*[[:space:]]*=' "$env_file" \
    | sed -E 's/^[[:space:]]*([A-Za-z_][A-Za-z0-9_]*)[[:space:]]*=.*/\1/' \
    | sort -u)
fi

missing=""
while IFS= read -r name; do
  [[ -z "$name" ]] && continue
  # Defined in shell?
  if [[ -n "${!name:-}" ]]; then
    continue
  fi
  # Defined in .env?
  if [[ -n "$defined_in_dotenv" ]] && grep -Fxq -- "$name" <<<"$defined_in_dotenv"; then
    continue
  fi
  missing+="$name "
done <<<"$vars"

if [[ -z "${missing// /}" ]]; then
  echo "[env-doctor] all \${VAR} references in $settings resolve from shell or .env." >&2
  exit 0
fi

echo "[env-doctor] unresolved variable references: ${missing% }" >&2
echo "[env-doctor] define them in the shell or in $cwd/.env (see .env.example for well-known Claude Code vars)." >&2

if [[ "${RULEPACK_ENV_DOCTOR_STRICT:-0}" == "1" ]]; then
  exit 2
fi
exit 0
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000'),

  ('set-env-var-doctor', '1.0.0', '.claude/commands/env-doctor.md',
$rpfile$---
description: Scan .claude/settings.json for unresolved ${VAR} references (env + hooks.*.env)
---

Run the env-var doctor and summarize its output for the user.

## Steps

1. Run `bash .claude/hooks/check_env_refs.sh < /dev/null` from the project
   root. (The `< /dev/null` makes the script fall back to `cwd="."` when it's
   not being invoked as a real SessionStart hook.)
2. Capture stdout + stderr.
3. Reply with:
   - A one-line status: OK (all resolved), WARN (some unresolved), or ERROR
     (settings.json missing or malformed).
   - The list of unresolved variables, if any.
   - For each unresolved variable, a one-line suggestion: "export in shell",
     "add to `.env`", or "remove from settings.json if unused".
4. If `.env.example` exists and references one of the unresolved vars, point
   the user at the template line that documents it.

## Notes

- The doctor reads repo-root `.env` in addition to the live shell — a
  variable defined there counts as resolved even if the current shell
  hasn't sourced it yet.
- By default the script exits 0 even when vars are missing (warn-only). If
  you want a failed resolution to block SessionStart, set
  `RULEPACK_ENV_DOCTOR_STRICT=1` in the environment; then the hook exits 2.
- Only `${VAR}` and `$VAR` forms inside string values of the top-level `env`
  block and `hooks.*.env` blocks are scanned. Interpolations in `command`
  strings are evaluated by the shell at hook time — not our concern here.
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000'),

  ('set-env-var-doctor', '1.0.0', '.env.example',
$rpfile$# .env.example — well-known Claude Code environment variables.
# Source: https://code.claude.com/docs/en/settings
#
# Copy to .env and fill in what you need. .env MUST be in .gitignore.
# The repo-root .env is picked up by Rulepack's env-doctor; Claude Code itself
# does not auto-load .env files — you still have to `export` these in your
# shell (or reference them from settings.json's top-level "env" block, which
# IS read by Claude Code on every session).

# --- API auth ------------------------------------------------------------
# Your Anthropic API key. Required unless you're signed in via OAuth.
ANTHROPIC_API_KEY=

# Optional: authentication token for enterprise / reverse-proxy setups.
# ANTHROPIC_AUTH_TOKEN=

# Optional: custom API base URL (self-hosted gateway, regional endpoint).
# ANTHROPIC_BASE_URL=

# --- Model selection -----------------------------------------------------
# Override the default model for every session. See:
# https://platform.claude.com/docs/en/about-claude/models/overview
# ANTHROPIC_MODEL=claude-opus-4-7

# --- Third-party platform credentials ------------------------------------
# Set only if you route through Amazon Bedrock.
# ANTHROPIC_BEDROCK_BASE_URL=

# Set only if you route through Google Vertex AI.
# ANTHROPIC_VERTEX_PROJECT_ID=

# --- Claude Code behaviour toggles ---------------------------------------
# Set to "1" to enable telemetry upload. Default off.
# CLAUDE_CODE_ENABLE_TELEMETRY=0

# Set to "1" to skip writing transcripts to disk.
# CLAUDE_CODE_SKIP_PROMPT_HISTORY=0

# Set to "1" to enable the PowerShell tool (Windows).
# CLAUDE_CODE_USE_POWERSHELL_TOOL=0

# Set to "1" to skip auto-install of the IDE extension.
# CLAUDE_CODE_IDE_SKIP_AUTO_INSTALL=0

# Set to "1" to disable built-in git commit/PR workflow instructions.
# CLAUDE_CODE_DISABLE_GIT_INSTRUCTIONS=0

# Set to "1" to show the away-summary recap when you return to a session.
# CLAUDE_CODE_ENABLE_AWAY_SUMMARY=0

# --- MCP ---------------------------------------------------------------
# Startup timeout (in milliseconds) for MCP servers. There is no per-tool
# timeout knob — don't invent one.
# MCP_TIMEOUT=30000

# --- Rulepack-specific ---------------------------------------------------
# Set to "1" to make env-doctor exit 2 when any reference is unresolved.
# RULEPACK_ENV_DOCTOR_STRICT=0
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- ap-parallel-agent-playbook --------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('ap-parallel-agent-playbook', '1.0.0', '.claude/rules/parallel-agents.md',
$rpfile$# Parallel sub-agents — when to fan out

## The rule

Before starting any research task bigger than a single file lookup, ask:
"Can I split this into independent branches and hand each one to its own
sub-agent?" If yes, do it — in a single assistant turn, spawn all the
sub-agents in parallel via the Task tool.

Sequential sub-agents are almost always the wrong default. Each sub-agent
has its own context window, so fanning out is not just faster — it keeps the
main thread's context clean.

## When NOT to fan out

- The sub-tasks depend on each other (B needs A's result).
- A single grep or file read answers the question.
- The overhead of describing five sub-task prompts exceeds the work.
- You're making one pinpoint edit — just do it.

## Default fan-outs

Three scenarios come up often enough to memorise. For each, the main thread
spawns the listed sub-agents in parallel and synthesises their findings.

### Feature planning (new feature from a spec)

- **Codebase scan** — one sub-agent reads the relevant modules and reports
  where the new feature will plug in, and which tests already cover the area.
- **External research** — one sub-agent searches the open web / docs for
  prior art, known pitfalls, and reference implementations.
- **Design draft** — one sub-agent drafts the implementation plan (file
  list, interface sketch, rollout order) based on the rule-of-thumb style
  used in this repo.

Synthesise: take the codebase facts, constrain the design draft with them,
and drop the external research into the "references" section of the plan.

### Bug diagnosis (stack trace or flaky test)

- **Root-cause analysis** — one sub-agent gets the stack trace / failing
  test and produces the top-three hypotheses with evidence from the code.
- **Log analysis** — one sub-agent reads the last N minutes of logs and
  flags anomalies (errors, retries, latency spikes) that correlate.
- **Recent changes** — one sub-agent runs `git log` on the affected files
  for the last two weeks and summarises which commits are plausibly at
  fault.

Synthesise: intersect the three results. The overlap is usually the fix.

### Competitive / landscape analysis

- **One sub-agent per competitor.** Each reports: product scope, pricing,
  positioning, latest public move, and the two-sentence "why they'd
  beat us / why they won't".

Synthesise: a side-by-side table plus a short "where we're exposed" note.

## Execution mechanics

- Spawn all sub-agents in the **same assistant message** (one tool-calls
  block, multiple `Task` calls). Claude Code runs them concurrently.
- Prefer the `general-purpose` sub-agent type unless the repo has defined
  more specific roles under `.claude/agents/`. Do NOT invent sub-agent
  type strings — only pass a type that has actually been registered.
- Make every sub-agent prompt a self-contained brief: scope, inputs,
  expected output shape, and how much detail is needed. Sub-agents
  cannot ask follow-up questions.
- Max five parallel sub-agents per message. Beyond that, the synthesis
  step eats the savings.

## Anti-patterns

- Spawning a sub-agent for a 30-second task the main thread could do
  inline.
- Fanning out **dependent** work — if sub-agent B needs A's result, run
  them sequentially.
- Asking each sub-agent to "also do the synthesis" — synthesis is the
  main thread's job, by design.
- Letting five sub-agents each write files — merge conflicts and partial
  state. Have sub-agents *report*; have the main thread *write*.

## /parallel

A slash command ships with this rule: typing `/parallel` asks Claude to
list the fan-out branches for the current task *before* starting work. Use
it whenever you catch yourself about to do something sequentially that has
independent parts.
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000'),

  ('ap-parallel-agent-playbook', '1.0.0', '.claude/commands/parallel.md',
$rpfile$---
description: List the parallel sub-agent fan-out for the current task before starting work
---

Before starting the current task, pause and sketch the parallel sub-agent
fan-out. Do not begin any work until the user confirms the plan.

## Steps

1. Restate the task in one sentence.
2. Decide whether it's a fan-out candidate. A task qualifies if it has
   **two or more independent branches** (no B-needs-A dependency). If
   not, say so and ask whether to proceed sequentially — stop there.
3. If it qualifies, list each branch with:
   - A short label (e.g. "Codebase scan", "External research").
   - The sub-agent type you'd use. Prefer `general-purpose` unless a
     more specific sub-agent is registered in `.claude/agents/` for this
     repo; **do not invent sub-agent type strings**.
   - The exact prompt you'd send the sub-agent (scope, inputs, expected
     output shape).
4. Note the synthesis step: what the main thread will combine from the
   sub-agent outputs.
5. Cap the fan-out at five branches. If you'd need more, collapse the
   weakest two into the main thread.
6. Stop and wait for the user's go/no-go before spawning anything.

## Reference

See `.claude/rules/parallel-agents.md` for the three default fan-out
scenarios (feature planning, bug diagnosis, competitive analysis) and the
anti-patterns to avoid.

## Notes

- One assistant message, multiple `Task` calls — that's the concurrency
  pattern. Claude Code runs them in parallel.
- Sub-agents cannot ask follow-up questions; each prompt must be
  self-contained.
- The main thread does the synthesis. Sub-agents *report*; the main
  thread *writes*.
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- ap-model-routing-rule -------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('ap-model-routing-rule', '1.0.0', '.claude/rules/model-routing.md',
$rpfile$# Model routing

## The rule

Match the model to the task shape. Three tiers, three defaults. Override
deliberately; never drift.

Model IDs are taken verbatim from the official models overview
(<https://platform.claude.com/docs/en/about-claude/models/overview>). Use
these exact strings when calling the API or setting `ANTHROPIC_MODEL`.

| Tier | Model | API ID | API alias |
|------|-------|--------|-----------|
| Deep  | Claude Opus 4.7   | `claude-opus-4-7`               | `claude-opus-4-7` |
| Default | Claude Sonnet 4.6 | `claude-sonnet-4-6`             | `claude-sonnet-4-6` |
| Fast  | Claude Haiku 4.5  | `claude-haiku-4-5-20251001`     | `claude-haiku-4-5` |

If you're on a legacy model (Opus 4.6, Sonnet 4.5, Opus 4.5, Opus 4.1,
Sonnet 4, Opus 4), migrate. Sonnet 4 and Opus 4 are already marked
deprecated by Anthropic.

## When to pick which tier

### Opus 4.7 — use when

- Architecture decisions, ADR writing, long-form design docs.
- Complex debugging where the root cause isn't obvious from the trace.
- Security review on authentication, authorisation, or tenant-isolation
  code.
- Multi-step reasoning with cross-file dependencies.
- Any task where correctness clearly outranks latency.

### Sonnet 4.6 — use when

- Routine implementation from a clear spec.
- Writing tests when the behaviour is well-defined.
- Refactors with a known plan.
- Simple bug fixes where the stack trace points at the fix.
- Documentation writing.
- Anything where Sonnet's speed matters and the problem isn't deeply
  interconnected.

Sonnet 4.6 is the right default for most day-to-day work.

### Haiku 4.5 — use when

- Syntax checks, linter-output interpretation.
- Trivial file moves, rename-only refactors.
- Parallel fan-out: five Haiku sub-agents doing quick scans is faster
  than one Opus doing all five serially.
- Quick classification or tagging passes.
- Anything where shallow reasoning suffices and latency matters.

## When to override

- **Escalate to Opus** if the "Sonnet task" turns out to have hidden
  interdependencies or a non-obvious root cause.
- **De-escalate to Haiku** if the "Sonnet task" is really five cheap
  passes that can be parallelised.
- **Do not override to cheaper models for cost reasons alone** inside a
  single task. Pick the model that gets the job done in fewer retries;
  fewer retries is the dominant cost.

## Anti-patterns

- Using Opus for a typo fix. It works, but latency hurts flow.
- Using Haiku for multi-file refactors. It'll compile but miss
  consequences.
- Chaining Haiku -> Sonnet -> Opus on the same task. Pick once; if you
  need to re-ask on Opus, restart with clean context.
- Referring to models by marketing names in code. Always use the API ID
  or alias above.

## Legacy model mapping

If a downstream system is pinned to a legacy model, migrate to the
current generation on the next release:

| Legacy              | Migrate to          |
|---------------------|---------------------|
| `claude-opus-4-6`   | `claude-opus-4-7`   |
| `claude-sonnet-4-5` | `claude-sonnet-4-6` |
| `claude-opus-4-5`   | `claude-opus-4-7`   |
| `claude-opus-4-1`   | `claude-opus-4-7`   |
| `claude-sonnet-4-0` | `claude-sonnet-4-6` |
| `claude-opus-4-0`   | `claude-opus-4-7`   |

Consult the deprecation notice before migrating production traffic:
<https://platform.claude.com/docs/en/about-claude/model-deprecations>.

## /model-check

A slash command ships with this rule: typing `/model-check` asks Claude
to name which model it would use for the current task and justify the
choice against the tiers above. Use it any time you're about to start a
multi-hour piece of work.
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000'),

  ('ap-model-routing-rule', '1.0.0', '.claude/commands/model-check.md',
$rpfile$---
description: Justify the model choice for the current task against the model-routing rule
---

Before starting real work on the current task, pick a model and justify the
choice against `.claude/rules/model-routing.md`. Do not begin work until the
user confirms the choice.

## Steps

1. Restate the current task in one sentence.
2. Classify it against the three tiers from the rule:
   - **Deep** — strategic, multi-step, cross-file, correctness-over-latency.
   - **Default** — routine implementation, clear spec, documented refactor.
   - **Fast** — syntax, renames, parallel cheap passes, shallow
     classification.
3. Name the model you'd use. Use the exact API ID or alias:
   - `claude-opus-4-7`
   - `claude-sonnet-4-6`
   - `claude-haiku-4-5-20251001` (alias `claude-haiku-4-5`)

   **Do not invent model strings.** If the task genuinely needs a variant
   not listed here, say so explicitly and cite
   <https://platform.claude.com/docs/en/about-claude/models/overview>.
4. Justify the choice in two lines: the tier-match reason + one risk (the
   case where you'd escalate or de-escalate mid-task).
5. Stop and wait for the user's go/no-go before proceeding.

## Reference

See `.claude/rules/model-routing.md` for the full rule, including the
legacy-model migration table and the anti-patterns list.

## Notes

- If the task is an explicit one-liner ("fix this typo"), just do it —
  model-check is for tasks big enough that the wrong tier costs real
  time.
- Don't chain Haiku -> Sonnet -> Opus on the same task. Pick once. If
  the first tier fails, restart with clean context on the higher tier.
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000')
on conflict (solution_id, version, path) do nothing;

-- -------------------------- rul-rules-style-lint --------------------------
insert into solution_files (solution_id, version, path, content, checksum_sha256)
values
  ('rul-rules-style-lint', '1.0.0', '.claude/hooks/lint_rules.sh',
$rpfile$#!/usr/bin/env bash
# lint_rules.sh
# PostToolUse(Edit) hook. Lints .claude/rules/*.md files edited in this turn
# for two quality markers:
#   RUL-01: max 300 lines per file.
#   RUL-05: no weak-language markers (should, try to, maybe, if possible).
#
# Contract: reads the hook payload from stdin as JSON (real Claude Code hook
# contract — no CLAUDE_* per-call env vars). Emits diagnostics on stderr.
# Exits 0 even when violations are found — PostToolUse(Edit) is observational,
# not a gate. If the script itself fails, exits non-zero.

set -euo pipefail

input=$(cat)

event=$(jq -r '.hook_event_name // ""' <<<"$input")
tool_name=$(jq -r '.tool_name // ""' <<<"$input")
cwd=$(jq -r '.cwd // "."' <<<"$input")

# Only act on PostToolUse(Edit) and PostToolUse(Write). Matcher in settings.json
# should already narrow; we defend in depth.
if [[ "$event" != "PostToolUse" ]]; then
  exit 0
fi
case "$tool_name" in
  Edit|Write|MultiEdit) ;;
  *) exit 0 ;;
esac

# Extract the file_path the edit targeted. Keys differ slightly by tool name:
# Edit/Write use `file_path`; MultiEdit uses `file_path` at the top level.
file_path=$(jq -r '.tool_input.file_path // .tool_input.path // ""' <<<"$input")

# Only lint rule files.
case "$file_path" in
  */.claude/rules/*.md) ;;
  *) exit 0 ;;
esac

# Prefer absolute path; tool_input.file_path is usually absolute but we guard.
target="$file_path"
if [[ "$target" != /* ]]; then
  target="$cwd/$target"
fi

if [[ ! -f "$target" ]]; then
  # File may have been deleted in this turn — nothing to lint.
  exit 0
fi

violations=0

# RUL-01: line count cap.
lines=$(wc -l < "$target")
if (( lines > 300 )); then
  echo "[lint-rules] $target: $lines lines (>300). Split into sub-rules; rule files should stay skimmable." >&2
  violations=$((violations + 1))
fi

# RUL-05: weak-language markers. Whole-word, case-insensitive. Skip fenced
# code blocks so quoted examples don't false-positive.
#
# Implementation notes:
#   - `\b` word boundaries are reliable in grep -E on GNU/BSD grep but not
#     portable in POSIX awk (mawk in particular rejects them). We therefore
#     strip fenced blocks with awk (preserving original line numbers via a
#     sentinel empty line) and then grep -E on the result.
weak_patterns=(
  '\bshould\b'
  '\btry to\b'
  '\bmaybe\b'
  '\bif possible\b'
)
pattern=$(IFS='|'; echo "${weak_patterns[*]}")

# Strip fenced code blocks by replacing their lines with blanks, keeping the
# total line count identical so line numbers from the filtered stream still
# map back to the original file.
stripped=$(awk '
  /^```/ { in_code = !in_code; print ""; next }
  in_code { print ""; next }
  { print }
' "$target")

while IFS= read -r hit; do
  [[ -z "$hit" ]] && continue
  # grep -n output format: "<line>:<match>"
  ln=${hit%%:*}
  echo "[lint-rules] $target:$ln weak-language marker" >&2
  violations=$((violations + 1))
done < <(printf '%s\n' "$stripped" | grep -nEi -- "$pattern" || true)

if (( violations > 0 )); then
  echo "[lint-rules] $violations violation(s) in $target. See .claude/rules/_lint.sh for pattern list." >&2
fi

exit 0
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000'),

  ('rul-rules-style-lint', '1.0.0', '.claude/rules/_lint.sh',
$rpfile$#!/usr/bin/env bash
# _lint.sh
# Standalone linter for .claude/rules/*.md — can be run from CI or manually.
# Same checks as the PostToolUse(Edit) hook (files/.claude/hooks/lint_rules.sh):
#   RUL-01: max 300 lines per file.
#   RUL-05: no weak-language markers (should, try to, maybe, if possible).
#
# Usage:
#   ./.claude/rules/_lint.sh
#   ./.claude/rules/_lint.sh path/to/rule.md [more.md ...]
#
# Exits 1 if any violation is found, 0 if clean. Use this in CI to enforce.

set -euo pipefail

cwd=$(pwd)
targets=()

if (( $# > 0 )); then
  targets=("$@")
else
  # Find all rule markdown files under the current dir.
  while IFS= read -r -d '' f; do
    targets+=("$f")
  done < <(find "$cwd/.claude/rules" -maxdepth 2 -type f -name '*.md' -print0 2>/dev/null)
fi

if (( ${#targets[@]} == 0 )); then
  echo "[lint-rules] no .claude/rules/*.md files found under $cwd" >&2
  exit 0
fi

weak_patterns=(
  '\bshould\b'
  '\btry to\b'
  '\bmaybe\b'
  '\bif possible\b'
)
pattern=$(IFS='|'; echo "${weak_patterns[*]}")

total_violations=0
for target in "${targets[@]}"; do
  if [[ ! -f "$target" ]]; then
    echo "[lint-rules] skip: $target (not a file)" >&2
    continue
  fi

  lines=$(wc -l < "$target")
  if (( lines > 300 )); then
    echo "$target:1: RUL-01 $lines lines (>300)"
    total_violations=$((total_violations + 1))
  fi

  # Strip fenced blocks by replacing their lines with blanks (keeps line
  # numbers consistent). Then grep -E picks up matches with word boundaries.
  stripped=$(awk '
    /^```/ { in_code = !in_code; print ""; next }
    in_code { print ""; next }
    { print }
  ' "$target")

  while IFS= read -r hit; do
    [[ -z "$hit" ]] && continue
    ln=${hit%%:*}
    echo "$target:$ln: RUL-05 weak-language marker"
    total_violations=$((total_violations + 1))
  done < <(printf '%s\n' "$stripped" | grep -nEi -- "$pattern" || true)
done

if (( total_violations > 0 )); then
  echo "[lint-rules] $total_violations violation(s) across ${#targets[@]} file(s)." >&2
  exit 1
fi

echo "[lint-rules] clean: ${#targets[@]} file(s)." >&2
exit 0
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000'),

  ('rul-rules-style-lint', '1.0.0', '.claude/rules/example-good-rule.md',
$rpfile$# Example rule — the target style

This file is an example of a rule that passes `_lint.sh`. Keep it as a
reference; copy its shape when you add new rules.

## Length

Rule files stay under 300 lines. If a topic needs more, split it into two
files and link between them. A reader who scrolls past one screen has
already lost the thread.

## Voice

Use imperative voice. Write "Do this." and "Never that." Avoid hedged
prose like "consider doing this when appropriate." The linter flags four
common hedges, listed here inside a fenced block so the linter itself
ignores them:

```text
should
try to
maybe
if possible
```

Those are fine inside fenced code blocks (e.g. when quoting someone
else's bad prompt), but not in rule prose. The linter strips fenced
blocks before scanning, so code examples are safe.

## Structure

- One rule = one file.
- Heading level 1 is the rule title; use `##` for sections.
- Front-load the rule. The first paragraph states the rule; examples
  follow.
- End with an "Anti-patterns" section if the rule has a sharp edge
  worth calling out — future readers will grep for it.

## Examples

### Good

> Run the formatter before every commit. The pre-commit hook enforces
> this; if the hook is missing, install `scripts/hooks/pre-commit` from
> the repo root.

### Bad

A hedged paragraph — kept inside a fenced block here so the linter does
not flag it — would read:

```text
You may want to try to run the formatter when possible, maybe before
committing. It's a good idea to do this if you have time.
```

That paragraph contains three distinct RUL-05 hits; in real rule prose
(outside a fenced block) the linter flags it immediately.

## Why the constraint exists

Rules that waffle get ignored. Rules that are short and direct get
internalised. This lint is cheap — one PostToolUse hook, no build
integration — and catches the drift before it compounds.

## Anti-patterns

- Writing a rule that covers five topics. Split it.
- Using conditional language ("if you have time", "when appropriate")
  to avoid committing to a position. Commit or delete the rule.
- Pasting a large code example that itself uses weak language, then
  expecting the reader to ignore it. The linter ignores fenced code,
  but humans don't.
$rpfile$,
    '0000000000000000000000000000000000000000000000000000000000000000')
on conflict (solution_id, version, path) do nothing;
