#!/usr/bin/env bash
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
