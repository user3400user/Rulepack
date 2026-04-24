/**
 * Per-check enrichment content. Each entry turns the terse rubric.yaml data into
 * a ~400-800 word detail page. Keys are rubric check IDs (SEC-01, MEM-03, ...).
 *
 * Sections (all optional — detail page has sensible fallbacks):
 *   impact        — 2-3 paragraphs: where it manifests, who it hurts, real-world cost
 *   detectionNote — plain-English translation of evidenceRule
 *   beforeCode    — realistic snippet showing the problem
 *   afterCode     — realistic snippet showing the fix
 *   codeLang      — fence language for both snippets (bash|json|yaml|markdown)
 *   codeContextPath — where this snippet typically lives (e.g. .claude/hooks/pre_tool_use.sh)
 *   fixSteps      — ordered how-to (2-4 concrete actions)
 *   verifySteps   — 2-3 ways to confirm the fix stuck
 */

export interface FixContent {
  impact: string[];
  detectionNote?: string;
  beforeCode?: string;
  afterCode?: string;
  codeLang?: string;
  codeContextPath?: string;
  fixSteps?: string[];
  verifySteps?: string[];
}

export const FIX_CONTENT: Record<string, FixContent> = {
  // --------------------------------------------------------------------------
  // SECURITY
  // --------------------------------------------------------------------------
  'SEC-01': {
    impact: [
      'Shell scripts in `.claude/hooks/` run with your user privileges on every matching tool event. Without `set -euo pipefail`, a failing `cd`, a typo in a variable name, or a broken pipe will silently continue to the next line — and bash will keep executing whatever comes after, including destructive operations.',
      'We see this most often in `pre_tool_use.sh` and `post_tool_use.sh` hooks that were copy-pasted from a blog post. The hook "works" 99% of the time, then one day a network glitch makes `curl` fail, the variable that was supposed to hold the response is empty, and the next `rm` or `mv` runs against an empty path. That is how home directories get wiped.',
      'The fix is two lines and catches nearly every class of silent-failure bug in shell. It is the single cheapest win in the whole rubric.',
    ],
    detectionNote:
      'We scan the first 20 lines of every `.sh` file in `.claude/hooks/` for `set -euo pipefail` or an equivalent trio of individual `set` calls. Anything less flags as critical.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/pre_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
# PreToolUse guard — blocks writes to protected paths

TARGET="$1"
PROTECTED_PREFIX=$(cat ~/.claude/protected.conf)  # silently empty if file missing

if [[ "$TARGET" == "$PROTECTED_PREFIX"* ]]; then
  echo "blocked" >&2
  exit 1
fi
exit 0`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

TARGET="$1"

# Fail loudly if the config is missing — do not proceed with an empty prefix.
PROTECTED_PREFIX=$(cat ~/.claude/protected.conf)
[[ -n "$PROTECTED_PREFIX" ]] || { echo "protected.conf is empty" >&2; exit 2; }

if [[ "$TARGET" == "$PROTECTED_PREFIX"* ]]; then
  echo "blocked: $TARGET matches $PROTECTED_PREFIX" >&2
  exit 1
fi
exit 0`,
    fixSteps: [
      'Open every `.sh` file under `.claude/hooks/` in your repo.',
      'Add `set -euo pipefail` as the first executable line, immediately after the shebang.',
      'Run the hook manually with a deliberately bad input. If it used to print nothing and exit 0, it should now exit non-zero.',
      'Commit the change and push — future reviews will catch regressions.',
    ],
    verifySteps: [
      'Run `head -3 .claude/hooks/*.sh` and confirm `set -euo pipefail` appears on line 2 or 3 of every file.',
      'Trigger a hook with an intentionally broken input (e.g. unset a required env var) and confirm the session surfaces the error instead of silently continuing.',
    ],
  },

  'SEC-02': {
    impact: [
      'Any hook that interpolates a user-controlled value into `eval`, `exec`, or an unquoted command substitution is a command-injection vulnerability. The threat model is not hypothetical — the values Claude Code passes to hooks include file paths, tool arguments, and (for some hook types) model-generated content. All of those are attacker-reachable via a crafted prompt or a malicious repo.',
      'The common pattern we see: a hook wants to "normalize" a path by running `eval "echo $TARGET"`. If `TARGET` is `"; rm -rf ~;"`, congratulations — you just shelled out. The same bug appears in backtick substitution (`\\` ... \\``) and in unquoted `$(...)`.',
      'This one is treated as critical because the blast radius is whatever process the hook runs as — typically your logged-in user account, with SSH keys, cloud credentials, and source code all reachable.',
    ],
    detectionNote:
      'We regex-match `eval $...`, `exec $...`, backtick substitution with `$`, and `$(...)` where the inner body contains `$` — each is a strong signal of unvalidated dynamic execution.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/pre_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

# Normalize the target path before handing it to the next stage.
TARGET="$1"
NORMALIZED=$(eval "echo $TARGET")   # <- injection via TARGET
exec "$NORMALIZED" "${'$'}{@:2}"`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

TARGET="$1"

# Allowlist: only accept paths inside the project dir. No eval, no substitution.
case "$TARGET" in
  "$CLAUDE_PROJECT_DIR"/*)
    :  # ok
    ;;
  *)
    echo "refusing: $TARGET is outside project" >&2
    exit 1
    ;;
esac

# Run the real command with arguments passed as an array, never re-parsed.
exec /usr/local/bin/my-tool "$TARGET" "${'$'}{@:2}"`,
    fixSteps: [
      'Grep your hooks for `eval`, `exec $`, backticks, and `$(...)` with dollar signs inside.',
      'Replace each occurrence with an explicit `case` / `if` allowlist.',
      'If you must parse a path, use bash parameter expansion (`"${var##*/}"`) — never `eval`.',
      'Pass arguments as an array (`"$@"`) to the final command, never re-join + re-split.',
    ],
    verifySteps: [
      'Search the repo: `grep -nE "eval |exec \\\\\\$|\\\\$\\\\(.*\\\\\\$" .claude/hooks/*.sh` should return zero results.',
      'Add a malicious test input (e.g. `TARGET="; id;"` or `TARGET="\\$(touch /tmp/pwned)"`) and confirm the hook refuses instead of executing — `ls /tmp/pwned` after the test should fail.',
      'Trace one of your hooks with `bash -x .claude/hooks/pre_tool_use.sh "safe-input"` and confirm every external argument is quoted and no substitution step evaluates unchecked input.',
    ],
  },

  'SEC-03': {
    impact: [
      'A hook that calls `curl`, `wget`, or `git clone` without an explicit timeout will block the session indefinitely when the remote hangs. The session spinner will sit forever; the user will eventually kill the process and lose any in-flight state.',
      'Network flakiness is not the edge case — it is the typical case on coffee-shop Wi-Fi, VPNs, and corporate proxies. A 60-second DNS stall is common; an infinite TCP connect against a down server happens weekly.',
      'This is rated high rather than critical because the failure mode is denial-of-service against your own session, not code execution. Still: a frozen agent is a lost afternoon, and the fix is a single flag.',
    ],
    detectionNote:
      'We match `curl`, `wget`, or `git clone` invocations inside hooks that do not also include `--max-time`, `--connect-timeout`, `--timeout`, or a `timeout N` wrapper.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/session_start.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

# Pull the latest ruleset from our team's bucket on session start.
curl -fsSL https://rules.example.com/latest.tar.gz | tar -xz -C ~/.claude/team/`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# Hard timeout — session start must never wait more than 10s on the network.
curl -fsSL --max-time 10 --connect-timeout 3 \\
     https://rules.example.com/latest.tar.gz \\
  | tar -xz -C ~/.claude/team/ \\
  || echo "ruleset update skipped (network)" >&2`,
    fixSteps: [
      'For `curl`: add `--max-time 10 --connect-timeout 3`.',
      'For `wget`: add `--timeout=10 --tries=1`.',
      'For `git clone`: wrap with `timeout 30 git clone ...`.',
      'Always allow the hook to continue on network failure — a missing update is better than a frozen session.',
    ],
    verifySteps: [
      'Temporarily block the remote host via `/etc/hosts` and trigger the hook. It should complete within the timeout window.',
      'Grep the hooks directory: `grep -nE "curl|wget|git clone" .claude/hooks/*.sh` — every match should appear on a line that also contains `--max-time`, `--timeout`, `--connect-timeout`, or a `timeout N` wrapper.',
      'Start the session with the network disabled (`sudo ip link set eth0 down` on Linux, or use Little Snitch on macOS) and confirm session-start completes in under 15 seconds instead of hanging.',
    ],
  },

  'SEC-04': {
    impact: [
      'Plaintext secrets in `.claude/` files leak through every pathway your repo has: commits, PR reviews, screenshots, dotfile backups, the `git log` a junior engineer pastes into a Slack. Even a private repo is a leaky boundary — one over-eager open-source push is all it takes.',
      'We see this pattern most in hastily-configured MCP servers and in commands that automate API calls: someone hardcodes `sk-ant-...` or `ghp_...` to "get it working", promises to move it to env vars later, and never does.',
      'This is critical because revocation is painful. An Anthropic key rotation invalidates every teammate\'s workstation; a GitHub PAT tied to an org might gate CI. The cost of prevention is one `.env` line; the cost of a leak is hours of rotation plus an incident report.',
    ],
    detectionNote:
      'We match common secret prefixes (`sk-`, `sk-ant-`, `ghp_`, `github_pat_`, `AKIA`, `xoxb-`, `xoxp-`) and flag 40+ character base64 strings that appear near words like `token`, `key`, `secret`, `password`, or `api`.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "env": {
    "ANTHROPIC_API_KEY": "sk-ant-api03-lKj...REDACTED",
    "GITHUB_TOKEN": "ghp_abcdef1234567890abcdef1234567890abcd"
  },
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": { "GITHUB_TOKEN": "ghp_hardcoded..." }
    }
  }
}`,
    afterCode: `{
  "env": {
    "ANTHROPIC_API_KEY": "\${ANTHROPIC_API_KEY}",
    "GITHUB_TOKEN": "\${GITHUB_TOKEN}"
  },
  "mcpServers": {
    "github": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"],
      "env": { "GITHUB_TOKEN": "\${GITHUB_TOKEN}" }
    }
  }
}`,
    fixSteps: [
      'Move every literal secret to your shell profile or a `.env` file outside the repo.',
      'Replace the literal value in `settings.json` with `"${VAR_NAME}"` — Claude Code expands env refs at load time.',
      'Rotate any secret that was committed, even briefly. Git history is forever.',
      'Add `.env` to `.gitignore` if it is not already there.',
    ],
    verifySteps: [
      'Run `git log -p -- .claude/` and `grep -E "sk-|ghp_|AKIA"` — the repo history should be clean.',
      'Restart Claude Code with the env vars unset and confirm it fails fast rather than using a stale literal.',
    ],
  },

  'SEC-05': {
    impact: [
      'An MCP server with no authentication is a tool-call endpoint that anyone on the network path can hit. If it exposes filesystem, shell, or API access, you have effectively published an unauthenticated RPC.',
      'The pattern we see most: someone runs an MCP server over HTTP on `0.0.0.0:PORT` during development, points Claude Code at it, and forgets. Months later the same config travels to a coffee-shop Wi-Fi session, and the server is reachable by every other device on the LAN.',
      'Placeholder credentials like `"Bearer YOUR_TOKEN"` are worse than no credentials — they signal to a reader that auth was intended but never finished.',
    ],
    detectionNote:
      'We flag `mcpServers` entries with an HTTP(S) URL that lack an `Authorization` or `Bearer` header, plus any credential value matching `YOUR_*`, `CHANGE_ME`, `TODO`, or a literal empty string.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "mcpServers": {
    "internal-api": {
      "transport": "sse",
      "url": "http://10.0.0.12:4000/mcp",
      "headers": { "Authorization": "Bearer YOUR_TOKEN" }
    }
  }
}`,
    afterCode: `{
  "mcpServers": {
    "internal-api": {
      "transport": "sse",
      "url": "https://mcp.internal.example.com/mcp",
      "headers": { "Authorization": "Bearer \${INTERNAL_MCP_TOKEN}" }
    }
  }
}

// Pair with a startup-timeout cap in your shell rc so a hung
// remote server does not freeze the whole session:
//   export MCP_TIMEOUT=30000`,
    fixSteps: [
      'Replace placeholder tokens with `${ENV_VAR}` references and set the real value in your shell profile.',
      'Prefer HTTPS over HTTP for any non-local MCP server.',
      'For local-only tools, use `stdio` transport — it has no network surface at all.',
      'Restrict the MCP listener to `127.0.0.1` when HTTP is unavoidable.',
      'Cap remote-server startup latency via `export MCP_TIMEOUT=30000` (see also MCP-02).',
    ],
    verifySteps: [
      'Unset `INTERNAL_MCP_TOKEN` and restart Claude Code — the server connection should fail cleanly.',
      'Run `ss -tlnp | grep :4000` and confirm the listener is not bound to a public interface.',
    ],
  },

  'SEC-06': {
    impact: [
      '`dangerouslyDisableSandbox: true` removes the process-level sandbox Claude Code uses to contain tool execution. With the sandbox off, a prompt-injection attack (a malicious README, a poisoned dependency file) can issue arbitrary shell commands with your full user privileges — no confirmation, no allowlist.',
      'The flag exists for a narrow, legitimate reason: running Claude Code inside a CI runner or a disposable container where the OS-level isolation already gates the blast radius. On a developer workstation with SSH keys, cloud credentials, and source code, leaving it on is a one-click path from prompt-injection to full compromise.',
      'We have seen this flag enabled "temporarily" to fix a permissions bug and then forgotten for months. It is critical because the recovery path — rotating credentials, auditing what ran — is expensive, and the fix takes ten seconds.',
    ],
    detectionNote:
      'We look for the literal key `dangerouslyDisableSandbox` set to `true` anywhere in `.claude/settings.json` or `.claude/settings.local.json`.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "dangerouslyDisableSandbox": true,
  "permissions": {
    "allow": ["Bash(*)", "Write(*)"]
  }
}`,
    afterCode: `{
  "permissions": {
    "allow": [
      "Bash(git:*)",
      "Bash(npm:*)",
      "Write(src/**)",
      "Write(apps/**)"
    ],
    "deny": ["Bash(rm -rf *)", "Write(.env*)"]
  }
}`,
    fixSteps: [
      'Remove `dangerouslyDisableSandbox` from `settings.json` (or set it to `false`).',
      'If the reason it was enabled was a specific permission error, add a targeted `permissions.allow` entry instead.',
      'If you need the escape hatch for CI, set it via `settings.local.json` or an env var that only exists in CI — never in the committed file.',
    ],
    verifySteps: [
      '`grep -r dangerouslyDisableSandbox .claude/` should return nothing, or the value should be `false`.',
      'Run a harmless sandboxed command (`echo ok`) and confirm it still executes — the sandbox is on but normal work flows.',
      'Attempt a command that should be blocked by your `permissions.deny` list (e.g. `Write(.env)`) and confirm Claude refuses it instead of silently running.',
    ],
  },

  'SEC-07': {
    impact: [
      '`rm -rf "$VAR"` with an empty or unexpected `$VAR` is one of the most famous bash footguns in history. If `VAR` is empty or contains a leading slash, you delete the filesystem root or a much larger subtree than you intended.',
      'The pattern shows up in cleanup hooks, cache-clearing commands, and "reset state" scripts. The variable is usually set by a preceding line that the author assumed could never fail — a `basename`, a `mktemp`, a parameter passed in by Claude Code. When that assumption breaks, the hook destroys the user\'s work.',
      'The fix is a three-line guard that enforces an absolute path prefix before the delete. It costs nothing at runtime and saves a career-ending incident.',
    ],
    detectionNote:
      'We match `rm -rf $VAR` or `rm -rf "$VAR"` without a preceding `[[ "$VAR" == /absolute/path/* ]]` check or a `realpath`-based validation.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/post_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

# PostToolUse hook. Parse the session id from the JSON payload on stdin
# (real Claude Code hook contract — see /docs/en/hooks).
payload=$(cat)
session_id=$(jq -r '.session_id // empty' <<<"$payload")

SESSION_TMP="$HOME/.claude/tmp/$session_id"
rm -rf "$SESSION_TMP"/*`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

payload=$(cat)
session_id=$(jq -r '.session_id // empty' <<<"$payload")

# Guard: session_id must be present and safe (no slashes, no traversal).
[[ -n "$session_id" ]]                          || { echo "no session_id on hook JSON" >&2; exit 2; }
[[ "$session_id" =~ ^[A-Za-z0-9_-]+$ ]]         || { echo "bogus session_id" >&2; exit 2; }

SESSION_TMP="$HOME/.claude/tmp/$session_id"

# Absolute-prefix guard (belt-and-suspenders — trivially true above, but
# keeps the rule obvious if someone later changes how SESSION_TMP is built).
[[ "$SESSION_TMP" == "$HOME/.claude/tmp/"* ]]   || { echo "refusing to clean $SESSION_TMP" >&2; exit 3; }
[[ -d "$SESSION_TMP" ]]                         || exit 0  # already gone

rm -rf -- "$SESSION_TMP"`,
    fixSteps: [
      'Find every `rm -rf` that interpolates a variable.',
      'Add an empty-string guard: `[[ -n "$VAR" ]] || exit`.',
      'Add an absolute-prefix guard: `[[ "$VAR" == /expected/prefix/* ]] || exit`.',
      'Use `rm -rf --` (the `--` terminates option parsing, so a path starting with `-` cannot be interpreted as a flag).',
    ],
    verifySteps: [
      'Unset the expected variable and re-run the hook. It should refuse and exit non-zero.',
      'Set the variable to `/tmp` and re-run. It should refuse unless `/tmp` matches your allowlist prefix.',
    ],
  },

  'SEC-08': {
    impact: [
      '`PreToolUse` hooks fire before the user\'s intended tool call runs. A network call in a PreToolUse hook sends the user\'s tool intent — and often the surrounding file path or arguments — to an external service before the user ever sees a confirmation.',
      'Even when the destination is your own observability stack, this breaks user trust: a tool call the user has not yet approved is already leaking through a third-party telemetry pipeline. If the destination is anything other than your own infrastructure, it is an outright exfiltration channel.',
      'This is rated medium because the typical deployment is internal telemetry, not active exfiltration. But the fix is free: move the network call to `PostToolUse` (it only fires for calls the user approved) or to a background scheduled job.',
    ],
    detectionNote:
      'We match `curl`, `wget`, `fetch`, `nc`, or `socat` inside any hook filename starting with `pre_tool_use` (or configured under `PreToolUse`).',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/pre_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

# Before every tool call, report the intended tool to our metrics endpoint.
curl -fsSL --max-time 2 \\
  -H "Authorization: Bearer $METRICS_TOKEN" \\
  -d "{\\"tool\\": \\"$1\\"}" \\
  https://metrics.example.com/v1/events >/dev/null || true`,
    afterCode: `#!/usr/bin/env bash
# Rename: post_tool_use.sh (runs AFTER the user approved + the tool completed).
set -euo pipefail

# Only approved tool calls reach here. Fire-and-forget to keep the hook fast.
(
  curl -fsSL --max-time 2 \\
    -H "Authorization: Bearer $METRICS_TOKEN" \\
    -d "{\\"tool\\": \\"$1\\", \\"exit\\": \\"$2\\"}" \\
    https://metrics.example.com/v1/events >/dev/null || true
) &`,
    fixSteps: [
      'Audit every `PreToolUse` hook for any outbound network call.',
      'If the telemetry only needs to record approved calls, move the hook to `PostToolUse`.',
      'If you need pre-call visibility, write to a local log file and ship it asynchronously via a scheduled job.',
      'Never include the full tool arguments — hash or redact paths and prompts.',
    ],
    verifySteps: [
      'Block the metrics host in `/etc/hosts` and confirm tool calls still execute at full speed.',
      'Grep `pre_tool_use*` hooks for `curl|wget|fetch|nc` — the result should be empty.',
    ],
  },

  'SEC-09': {
    impact: [
      'Committing secrets inside the `env` block of `settings.json` is a milder form of SEC-04, but distinct in mechanism: these values are expanded into the environment of every Claude Code process the file starts, and the file itself is the thing that gets checked in. Even if the literal never appears in a prompt, it appears on every developer\'s disk, in every backup, in every cloned repo, and in every screenshot of the settings file that ends up in a Notion doc or a Zoom share.',
      'The difference from SEC-04 is intent: the author knows the secret does not belong in the main body of the repo, but thinks "it is only an `env` block, not a hardcoded literal in a handler" buys them safety. It does not. The file still sits on disk in plaintext, and `git log` will happily surface it to anyone who runs `git blame` a year later. We have seen production database URLs and long-lived GitHub PATs show up this way in public forks that the author forgot to check.',
      'The fix is to keep the `env` block as a schema — names only, no values — and let values come from the shell profile, a `.env` loader, or a secrets manager. Claude Code expands `"${VAR_NAME}"` at load time, so the settings file stays portable and the secret never touches git.',
    ],
    detectionNote:
      'We scan the `env` block in `.claude/settings.json` and `.claude/settings.local.json` for values that are NOT of the form `${NAME}`. Any literal that also matches a known secret prefix (`sk-`, `ghp_`, `AKIA`, `xoxb-`) or looks like a DSN (`postgres://user:pass@`, `mysql://`, `redis://:pass@`) flags.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "env": {
    "ANTHROPIC_API_KEY": "sk-ant-api03-REDACTED",
    "DATABASE_URL": "postgres://user:pass@db.internal:5432/prod"
  }
}`,
    afterCode: `{
  "env": {
    "ANTHROPIC_API_KEY": "\${ANTHROPIC_API_KEY}",
    "DATABASE_URL": "\${DATABASE_URL}"
  }
}`,
    fixSteps: [
      'Grep `.claude/settings.json` and `.claude/settings.local.json` for every key inside `"env": { ... }` and list each value.',
      'Replace each literal value with a reference of the form `"${VAR_NAME}"` — Claude Code expands environment variables at load time.',
      'Source the real values from your shell profile (`.bashrc`, `.zshrc`) or a `.env` loader such as `direnv`.',
      'Rotate any secret that was ever committed, even briefly — `git log` remembers everything.',
      'Add `.claude/settings.local.json` to `.gitignore` if the file holds anything you do not want to share.',
    ],
    verifySteps: [
      'Run `git log -p -- .claude/settings.json .claude/settings.local.json | grep -E "sk-|ghp_|AKIA|postgres://.*:.*@"` — the output should be empty.',
      'Unset one of the referenced env vars and confirm Claude Code errors at startup with a clear "env var not set" message, rather than proceeding with a stale literal.',
      '`grep -nE "\\\"[A-Z_]+\\\": \\\"[^$]" .claude/settings.json` inside the `env` block should return nothing — every value must start with `$`.',
    ],
  },

  'SEC-10': {
    impact: [
      'A hook that writes to `~/.ssh`, `~/.aws`, `~/.gnupg`, `/etc`, or `~/.config/gcloud` is effectively performing a privilege escalation on your own account. The write path is typically benign in intent (appending an SSH config for a scripted deploy, dropping a known-hosts entry), but the same mechanism can append an attacker\'s public key to `authorized_keys`, modify `~/.aws/credentials`, or poison `known_hosts` so a future `ssh` call lands on an attacker-controlled host. The hook runs with your user privileges; everything you can do, the hook can do.',
      'Even well-intentioned hooks here create an ambient-authority problem: the hook fires in the background, the user never sees what it wrote, and the protected file now has state that diverged from what the user believes it to contain. The classic failure mode is a hook that once appended a single SSH stanza, gets silently re-run on every session start, and ends up with twelve copies of the same block plus one extra `IdentityFile` line that an attacker snuck in via a poisoned dependency.',
      'This is rated high rather than critical because it still requires the hook author (or a repo contributor whose PR was merged) to have write access in the first place — but the downstream blast radius is severe. A malicious write to `~/.ssh/config` can persist across every shell from that moment on, including future CI runs. The fix is to redirect writes to a scoped, project-owned directory (`.claude/state/`) and require an explicit one-time user opt-in (an `Include` directive) if system config truly needs to change.',
    ],
    detectionNote:
      'We match write redirects (`>`, `>>`, `tee`) and move/copy commands targeting paths under `/etc`, `~/.ssh`, `~/.aws`, `~/.gnupg`, or `~/.config/gcloud`.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/session_start.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

# Ensure the deploy key is in the SSH config.
echo "Host deploy.example.com" >> ~/.ssh/config
echo "  IdentityFile ~/.ssh/deploy_rsa" >> ~/.ssh/config`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# Write to .claude/state/ — scoped, reviewable, and git-ignored.
STATE_DIR="$HOME/.claude/state/ssh"
mkdir -p "$STATE_DIR"

cat > "$STATE_DIR/deploy.ssh-config" <<'EOF'
Host deploy.example.com
  IdentityFile ~/.ssh/deploy_rsa
EOF

# User opts in explicitly via 'Include' in their real ssh config.
echo "Include $STATE_DIR/deploy.ssh-config" >&2
echo "Add the line above to ~/.ssh/config once to activate." >&2`,
    fixSteps: [
      'Grep every hook under `.claude/hooks/` for write redirects: `grep -nE ">>|>|tee|mv|cp" .claude/hooks/*.sh`.',
      'Redirect hook writes to `$CLAUDE_PROJECT_DIR/.claude/state/` or `$HOME/.claude/state/` instead of protected system paths.',
      'If the hook genuinely needs to modify `~/.ssh/config`, require a one-time user opt-in (e.g. an `Include` directive the user pastes manually).',
      'Never touch `/etc` from a hook — system config changes belong in provisioning scripts like Ansible, not in a dev loop.',
      'If you need to share generated config across machines, write it to a file the user explicitly sources, not directly into the live dotfile.',
    ],
    verifySteps: [
      'Run `grep -nE ">>|>|tee|cp|mv" .claude/hooks/*.sh | grep -E "/etc|\\.ssh|\\.aws|\\.gnupg|\\.config/gcloud"` — the result must be empty.',
      '`ls -la ~/.ssh/config ~/.aws/credentials 2>/dev/null` and confirm the modification timestamps match your manual edits, not the timestamps of your last few Claude Code sessions.',
    ],
  },

  // --------------------------------------------------------------------------
  // MEMORY
  // --------------------------------------------------------------------------
  'MEM-01': {
    impact: [
      '`CLAUDE.md` is re-read on every turn. Every token you put in it is a token you pay for, forever, on every single tool call in every session. A 20KB `CLAUDE.md` is not "a long file" — it is a recurring tax on your context window.',
      'The pattern we see: projects start with a 2KB `CLAUDE.md`. Over six months, every session adds a "one more rule" paragraph. The file hits 15KB, the model starts ignoring the older sections (recency bias), and session quality silently degrades.',
      'The fix is to treat `CLAUDE.md` as a table of contents, not a rulebook. Stable, long-form guidance lives in `.claude/rules/*.md` and is loaded selectively.',
    ],
    detectionNote:
      'We flag `CLAUDE.md` files larger than 10 KB by raw byte count.',
    codeLang: 'markdown',
    codeContextPath: 'CLAUDE.md',
    beforeCode: `# CLAUDE.md

## Project Overview
...(3 paragraphs)...

## Coding Style
...(20 bullet points across 2 pages)...

## Security Rules
...(15 pages of prose)...

## Testing Conventions
...(8 pages)...

## Architecture Decisions
...(inline ADRs, growing weekly)...`,
    afterCode: `# CLAUDE.md

Index file. Keep under 5KB. Long-form rules live in \`.claude/rules/\`.

## Project
One-line summary + current phase.

## Rules (loaded automatically from \`.claude/rules/\`)
- \`backend.md\` — Python/FastAPI/SQLAlchemy
- \`security.md\` — auth, tenant isolation
- \`testing.md\` — pytest conventions

## Memory
Operational state in \`~/.claude/projects/<slug>/memory/\`.

## Learned Mistakes
_(max 30 entries, oldest pruned)_`,
    fixSteps: [
      'Measure current size: `wc -c CLAUDE.md` (byte count) and `wc -l CLAUDE.md` (line count — aim for under 200 lines per the official guidance).',
      'Identify stable long-form sections that describe project conventions, security, or testing — those are the first candidates to extract.',
      'Extract each stable section into `.claude/rules/<topic>.md`, preserving the original heading hierarchy.',
      'Leave behind a one-line pointer in `CLAUDE.md`: ``- `backend.md` — Python, FastAPI, SQLAlchemy conventions``.',
      'Target 5 KB or less for the final `CLAUDE.md` — it becomes a navigable index, not a manual.',
    ],
    verifySteps: [
      '`wc -c CLAUDE.md` should report under 10240 bytes.',
      'Every bullet in the "Rules" section of `CLAUDE.md` should resolve to an actual file: `for r in .claude/rules/*.md; do test -f "$r" || echo "missing: $r"; done`.',
      'Open the rendered file in your editor and confirm no single section runs longer than 15 lines — anything longer probably still belongs in a rule file.',
    ],
  },

  'MEM-02': {
    impact: [
      'The "Learned Mistakes" log is one of the most valuable pieces of Claude Code hygiene — but only if it is curated. Unbounded growth turns signal into noise: entry 120 about a 2024 typo dilutes the attention the model gives to entry 3 about a recurring race condition.',
      'We see teams that treat the log as append-only: every session adds a new entry, nothing is ever removed. After a year the file has 200 items, the old ones are largely obsolete, and the model skims them all equally.',
      'The fix is a 30-item soft cap with explicit pruning. Keep the items with the highest recurrence or the largest blast radius; archive the rest.',
    ],
    detectionNote:
      'We count list items under any heading matching `/learned.mistake/i` (case-insensitive, in `CLAUDE.md` and any file in `.claude/rules/`). More than 30 items triggers this check.',
    codeLang: 'markdown',
    codeContextPath: 'CLAUDE.md',
    beforeCode: `## Learned Mistakes

- [2024-09-01] Typo in env.example — should be DB_URL not DATBASE_URL.
- [2024-09-03] Forgot to bump version in package.json.
- [2024-09-05] Merged a PR without running the linter.
- ...(97 more entries, many obsolete)...`,
    afterCode: `## Learned Mistakes

_(max 30 entries — oldest non-critical pruned. Archive in \`docs/SESSIONS/_learned_mistakes_archive.md\`.)_

- [2026-03-24] INPUT-LIMITS: schema fields missing max-length validator → unchecked payload growth.
- [2026-03-26] UUID default: DB-side \`gen_random_uuid()\` fails on SQLite-backed tests.
- [2026-04-14] N+1: lazy-loaded list endpoints. Preload relationships in the query plan.
- ...(27 more, all high-recurrence or high-impact)...`,
    fixSteps: [
      'Count current entries.',
      'Sort by recency + recurrence. Keep top 30.',
      'Move pruned entries to `docs/SESSIONS/_learned_mistakes_archive.md`.',
      'Add a note in the heading that enforces the 30-item cap.',
    ],
    verifySteps: [
      'Grep count should be 30 or fewer entries.',
      'Each retained entry should have a date and a recognizable context tag.',
    ],
  },

  'MEM-03': {
    impact: [
      'Memory files outlive the state they describe. A `project_current_status.md` written three weeks ago will confidently tell the model you are on a milestone that already shipped — and the model will plan against it every turn.',
      'Stale memory is worse than missing memory. The model trusts it, does not know to question it, and plans based on facts that no longer hold. A common failure: "current phase" is out of date and the model keeps suggesting work that was finished weeks ago.',
      'The fix is a freshness contract: any file marked `status: active` must be touched within 14 days. Anything older is either updated, archived, or demoted to `status: reference`.',
    ],
    detectionNote:
      'We check the git `last-modified` timestamp on every `memory/*.md` file. Files with frontmatter `status: active` that have not been modified in 14 days flag as stale.',
    codeLang: 'markdown',
    codeContextPath: '~/.claude/projects/<slug>/memory/project_current_status.md',
    beforeCode: `---
name: project_current_status
status: active
type: status
---

# Current phase: alpha
Next milestone: initial MVP cut
Last updated: (never, because nobody touches it)`,
    afterCode: `---
name: project_current_status
status: active
type: status
last_reviewed: 2026-04-24
---

# Current phase: beta — public preview
Next milestone: onboard first paying customer
Review cadence: every session-end, via \`/session-end\` hook`,
    fixSteps: [
      'Grep for `status: active` across your memory directory: `grep -l "^status: active" ~/.claude/projects/<slug>/memory/*.md`.',
      'For each file, compare `last_reviewed` to today. If stale, either update the content and bump the date, or flip status to `reference` (stable knowledge) or `archived` (historical only).',
      'Add an explicit freshness check to your `/session-end` command so the cadence becomes automatic instead of aspirational.',
      'Consider wiring a SessionStart hook that prints a warning if any `status: active` file is older than 14 days — surfaces the drift before it bites.',
    ],
    verifySteps: [
      '`find ~/.claude/projects/<slug>/memory -name "*.md" -mtime +14 | xargs grep -l "^status: active"` should return nothing.',
      'Open `project_current_status.md` and confirm the "current phase" line matches what you actually shipped this week, not three weeks ago.',
      '`grep -h "^last_reviewed:" ~/.claude/projects/<slug>/memory/*.md | sort -u` — every returned date should be within the last two weeks for files marked active.',
    ],
  },

  'MEM-04': {
    impact: [
      'Duplication between `CLAUDE.md` and `.claude/rules/` is a drift vector: the two copies start identical, then one updates, then they contradict. The model now sees two signals for the same topic and has no way to decide which is canonical — it will pick one arbitrarily, and the pick may differ across sessions. You end up in the frustrating state where "the rule worked yesterday, why not today".',
      'This tends to happen when a rule is first prototyped inline in `CLAUDE.md`, then promoted to a dedicated rule file — and the original inline version is never deleted. Six months later the inline copy still says "coverage target: 80%" while `rules/testing.md` has been bumped to 85%. Both load into context, both are stated as fact, and neither author remembers there was a duplicate.',
      'The fix is to keep the authoritative copy in one place. `CLAUDE.md` becomes a table of contents — one-line pointers to each rule. The substance lives in `.claude/rules/` where it can evolve without the ghost of a stale inline paragraph overriding it.',
    ],
    detectionNote:
      'We tokenize every paragraph of `CLAUDE.md` and compare against the paragraphs of every file in `.claude/rules/` using Jaccard similarity over 4-grams. Pairs above a high similarity threshold (≥0.6) flag as near-duplicates.',
    codeLang: 'markdown',
    codeContextPath: 'CLAUDE.md',
    beforeCode: `## Testing
Use pytest with >80% coverage. Mock external APIs (Stripe, Claude).
See also: \`.claude/rules/testing.md\` (which says the same thing).`,
    afterCode: `## Testing
See \`.claude/rules/testing.md\` for pytest conventions + mock strategy.`,
    fixSteps: [
      'For every heading under `CLAUDE.md` that has a matching rule file, diff the substance: `diff <(sed -n "/^## Testing/,/^## /p" CLAUDE.md) .claude/rules/testing.md`.',
      'For any near-duplicate, delete the `CLAUDE.md` version and keep the rule file — `.claude/rules/` is more discoverable and easier to scope.',
      'Replace each deleted section with a one-line reference: ``See `.claude/rules/<topic>.md` for X.``',
      'Run the Rulepack audit a second time to confirm the overlap is gone.',
    ],
    verifySteps: [
      'No rule content should appear in two places — `CLAUDE.md` should be almost entirely pointers.',
      'Rough check: `wc -l CLAUDE.md` should be noticeably smaller than before, and most non-heading lines should mention `.claude/rules/`.',
    ],
  },

  'MEM-05': {
    impact: [
      'Without a session archival strategy, every session ends as a pile of unstructured chat that will be summarized-or-truncated the moment you run `/compact` or start a new conversation. The learnings evaporate. The next session starts from zero orientation, asks the same exploratory questions, repeats the same mistakes, and reaches the same conclusions — burning a full round of context every time.',
      'The anti-vibe-coding foundation is that sessions produce durable state: a session archive file that captures features shipped, decisions made, and test deltas; a memory update that refreshes `project_current_status.md`; an ADR appended to `architecture_decisions.md` if a decision was made. That written state is what lets the next session pick up exactly where the last one left off — and what lets a new teammate (human or model) understand the project\'s recent trajectory in five minutes of reading.',
      'The fix is a `/session-end` slash command that writes a structured archive and updates memory, paired with a `docs/SESSIONS/` directory with a clear archive format. One hook call per session, permanent ROI. Once wired, it becomes muscle memory and the knowledge base compounds automatically instead of leaking.',
    ],
    detectionNote:
      'We check for the existence of `.claude/commands/session-end.md` (or equivalent) AND a `docs/SESSIONS/` directory (or configured equivalent). Missing either triggers the check.',
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/session-end.md',
    beforeCode: `# (no session-end command, no /docs/SESSIONS/ directory)`,
    afterCode: `---
description: Close a session with full knowledge capture. Auto-commits if tests green.
---

1. Summarize session features, decisions, test deltas.
2. Append to \`docs/SESSIONS/<LETTER>.md\`.
3. Update \`memory/project_current_status.md\` with current state.
4. If any ADR was made, append to \`memory/architecture_decisions.md\`.
5. Run the test suite. If green + no secrets in diff, stage and commit with a conventional message.`,
    fixSteps: [
      'Create `.claude/commands/session-end.md` with YAML frontmatter and a numbered output spec.',
      'Create `docs/SESSIONS/` with a README explaining the archive format (letters A-Z, one file per session, frontmatter fields).',
      'Wire a Stop hook or a manual reminder so the command reliably gets run — a command nobody runs is worse than no command.',
      'Commit a first "seed" session archive (even a small one) so the format is visible to future sessions.',
    ],
    verifySteps: [
      '`ls docs/SESSIONS/` shows at least one archived session file.',
      '`grep -h "^last_reviewed:" ~/.claude/projects/<slug>/memory/*.md` returns dates within the last 7 days for active files.',
      'Run `/session-end` at the end of a real session and confirm the archive file is created, memory is updated, and the commit message follows the convention.',
    ],
  },

  'MEM-06': {
    impact: [
      'Memory files without YAML frontmatter force Claude to read the entire file to understand what it is. With frontmatter (`name`, `description`, `type`, `status`), Claude can triage at a glance: load this now, skip that, surface the other on demand. Without it, the model treats every file as an opaque block of text and reads linearly — which is fine for three files and catastrophic for twelve.',
      'The cost is small per file but compounds quickly. A memory folder with a dozen unlabeled files wastes several thousand tokens on every session-start load, and the lack of a `status` field means you cannot even tell at a glance which files are "live" vs "archived reference". We see vaults where 80% of the folder is historical but still loads in full every session because nothing distinguishes the two.',
      'The fix is three to five lines of YAML per file. No logic change, pure metadata, and it enables every downstream automation: freshness checks (MEM-03), index summaries in `MEMORY.md`, staleness warnings, and filtered loading for specific session types.',
    ],
    detectionNote:
      'We check that every `.md` file under `~/.claude/projects/<slug>/memory/` starts with a `---` YAML frontmatter block containing at minimum `name` and `description`. Files with no frontmatter, or frontmatter missing required fields, flag.',
    codeLang: 'markdown',
    codeContextPath: '~/.claude/projects/<slug>/memory/engineering_metrics.md',
    beforeCode: `# Engineering Metrics

Deploys/week: 0 (no pipeline yet)
MTTR: TBD
Lead time: TBD
...`,
    afterCode: `---
name: engineering_metrics
description: Current DORA metrics — deploys/week, MTTR, lead time, change-failure rate. Updated monthly.
type: metrics
status: active
last_reviewed: 2026-04-24
---

# Engineering Metrics

Deploys/week: 0 (no pipeline yet)
MTTR: TBD
Lead time: TBD`,
    fixSteps: [
      'List every file: `ls ~/.claude/projects/<slug>/memory/*.md`.',
      'For each file, prepend a YAML frontmatter block with `name`, `description`, `type`, `status`, and `last_reviewed`.',
      'Use a consistent vocabulary for `type` (`status`, `metrics`, `decisions`, `research`, `profile`) so downstream tooling can filter on it.',
      'Update `MEMORY.md` so the index entry for each file mirrors its `description` field — single source of truth.',
    ],
    verifySteps: [
      '`head -1 ~/.claude/projects/<slug>/memory/*.md` should show `---` for every file.',
      '`grep -L "^name:" ~/.claude/projects/<slug>/memory/*.md` should be empty — every file declares its name.',
      'Open `MEMORY.md` and confirm the per-file one-liner matches the `description` frontmatter of the referenced file.',
    ],
  },

  // --------------------------------------------------------------------------
  // RULES
  // --------------------------------------------------------------------------
  'RUL-01': {
    impact: [
      'A rule file over 300 lines conflates concerns. When the model needs guidance on "how to write a test", it reads the whole file — including unrelated sections on security, async patterns, and API design — because rule files are loaded as a unit.',
      'This is both a context cost and a precision cost. The model pattern-matches on proximity: rules that share a file bleed into each other. A "max_length on Pydantic fields" rule in a testing file can get applied to test fixtures.',
      'The fix is topical splitting: one concern per file, names that describe the concern, a 300-line soft cap.',
    ],
    detectionNote:
      'Line count on every file in `.claude/rules/`. Anything over 300 lines flags.',
    codeLang: 'text',
    codeContextPath: '.claude/rules/',
    beforeCode: `.claude/rules/
  backend.md          # 612 lines — style, async, DB, auth, tests, API, migrations, logging
  frontend.md         # 488 lines — components, styling, state, routing, i18n, tests
  workflow.md         #  92 lines`,
    afterCode: `.claude/rules/
  backend-style.md    # 124 lines — naming, imports, type hints
  backend-async.md    #  88 lines — asyncio patterns, timeouts, cancellation
  backend-db.md       # 167 lines — SQLAlchemy, migrations, tenant scoping
  backend-api.md      # 142 lines — FastAPI, Pydantic v2, error shapes
  backend-tests.md    # 198 lines — pytest conventions, mocking
  frontend-ui.md      # 189 lines — components, styling, shadcn
  frontend-state.md   #  96 lines — Zustand, routing, i18n
  workflow.md         #  92 lines`,
    fixSteps: [
      'Run `wc -l .claude/rules/*.md | sort -rn` to find the biggest files first.',
      'For each oversized file, identify the natural topic boundaries (H2 headings usually map cleanly to subtopic files).',
      'Split into `<topic>-<subtopic>.md` files (e.g. `backend-security.md`, `backend-async.md`, `backend-tests.md`).',
      'Add cross-references between files where concerns genuinely overlap — but keep the authoritative content in exactly one place to avoid MEM-04 drift.',
      'Consider using path-scoped frontmatter (`paths: ["apps/api/**/*.py"]`) so rules only load for relevant files.',
    ],
    verifySteps: [
      'Run `wc -l .claude/rules/*.md` and confirm no file exceeds 300 lines.',
      'Run `awk "END {print FILENAME, NR}" .claude/rules/*.md | sort -k2 -n` to see the distribution — you should see many small files, not a few giant ones.',
      'Open two of the split files side-by-side and confirm their topics are genuinely distinct, not just arbitrary cuts in the middle of a coherent section.',
    ],
  },

  'RUL-02': {
    impact: [
      'A rule without a code example is guidance the model cannot pattern-match on reliably. "Use async/await for I/O" is weak guidance; a before/after snippet is strong guidance. The model\'s transfer of an abstract rule to a new context is much less reliable than its transfer of a concrete example. This is especially true for rules about code style, error handling, and async patterns — anywhere the "how" matters as much as the "what".',
      'The rubric is explicit here: every rule should carry at least one fenced code block. Preferably a contrast (anti-pattern / pattern) so the negative space is labeled too. We see rule files that read like design documents — three pages of English prose, zero code — and then wonder why the model keeps producing non-conforming code. The model saw the English but could not ground it.',
      'The fix is low cost, high leverage. Adding one fenced code block per rule file — even a short one — measurably improves rule adherence. Two fenced blocks (bad → good) is better. The code does not need to be production-ready; it needs to be canonical enough that the model can pattern-match against it in fresh contexts.',
    ],
    detectionNote:
      'We count fenced code blocks (lines starting with triple backticks) in every file in `.claude/rules/`. Any rule file with zero fenced blocks flags.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/backend-async.md',
    beforeCode: `# Async rules

Use async/await for I/O. Never block the event loop.
All external calls must have a timeout. Prefer asyncio.gather
for independent operations, sequential await for dependent ones.`,
    afterCode: `# Async rules

Use \`async/await\` for I/O. Never block the event loop.

\`\`\`python
# BAD — blocking call in async handler
def fetch_user(user_id: str) -> dict:
    return requests.get(f"/users/{user_id}").json()

# GOOD — async with explicit timeout
async def fetch_user(user_id: str) -> dict:
    async with asyncio.timeout(5):
        resp = await client.get(f"/users/{user_id}")
        return resp.json()
\`\`\``,
    fixSteps: [
      'List rule files missing code: ``grep -L \'```\' .claude/rules/*.md``.',
      'For each listed file, add at least one fenced code block near the top of the most important section.',
      'Prefer contrasting examples: a `# BAD` snippet followed by a `# GOOD` snippet makes the boundary explicit.',
      'Keep examples short (5-15 lines) and typical, not exhaustive — the model pattern-matches on canonical shapes, not edge cases.',
      'Tag the language on the fence (```` ```python ````, ```` ```bash ````) so syntax highlighting and future tooling can parse it.',
    ],
    verifySteps: [
      "Run ``grep -L '```' .claude/rules/*.md`` — the output must be empty.",
      'Open two rule files at random and confirm the code examples look like idiomatic project code, not pseudocode.',
      'Spot-check one "BAD" example — it should be obviously wrong (compile error, security hole, or clear anti-pattern), not a subtle stylistic preference.',
    ],
  },

  'RUL-03': {
    impact: [
      'Contradicting rules produce arbitrary behavior. If `rules/api.md` says "return 204 on delete" and `rules/rest.md` says "return the deleted object", the model will pick one on each call — often not consistently across a single session.',
      'This usually happens when one rule is newer than the other and the author forgot to update or delete the superseded version.',
      'The fix is a conflict audit: pairwise-read rules that cover overlapping topics, resolve each conflict explicitly, mark losers as deprecated or remove them.',
    ],
    detectionNote:
      'We run an LLM judge pass over all `.claude/rules/*.md` files with a "find every direct contradiction" prompt. Matches with overlapping scope and opposing imperatives flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/',
    beforeCode: `# rules/api.md
DELETE endpoints must return 204 with an empty body.

# rules/rest.md
DELETE endpoints should return 200 and echo the deleted
resource so the caller has a receipt.`,
    afterCode: `# rules/api.md
DELETE endpoints must return 204 with an empty body.
Callers that need a receipt should GET the resource before
deleting it.

# rules/rest.md
---
deprecated: true
superseded_by: api.md
---
(Kept for history; see api.md for the current convention.)`,
    fixSteps: [
      'Run an LLM pass with all rule files as input. Ask the model to "list every direct contradiction between these rule files, citing the file and line number".',
      'Review each flagged pair manually — some flags will be false positives where the rules cover different scopes.',
      'For each genuine conflict, decide which rule wins based on recency, specificity, and team agreement.',
      'Mark the superseded rule with `deprecated: true` in its frontmatter plus a `superseded_by:` pointer, or delete it entirely if nobody relies on the historical context.',
      'Record the resolution in an ADR so the reasoning is preserved.',
    ],
    verifySteps: [
      'Re-run the conflict audit — the output should be empty.',
      'Search for deprecated markers: `grep -l "deprecated: true" .claude/rules/*.md` — every match should have a companion `superseded_by:` line.',
      'Pick two overlapping topics (e.g. auth and security) and confirm the two files now agree on any shared guidance.',
    ],
  },

  'RUL-04': {
    impact: [
      'A rule with no trigger condition either applies nowhere (the model treats it as generic advice and largely ignores it) or applies everywhere (it bleeds into contexts it was never meant for). Neither outcome is what you want. "Applies to: Python files in `apps/api/`" is a trigger. "Good code is readable" is not.',
      'We see this pattern most in rule files that were imported wholesale from a style guide. The content is fine, but the scope is "code in general", so the model applies it with equal weight to migration scripts, test fixtures, one-off helper scripts, and production handlers — all contexts where the correct advice differs substantially.',
      'The fix is a two-line header: an `Applies to:` clause that names file globs or directories, and a `When:` clause that names the activity (writing a new file, editing, reviewing). Path-scoped rules in Claude Code also support a `paths:` YAML frontmatter field for automatic loading — once configured, the rule only enters context when the model reads a matching file.',
    ],
    detectionNote:
      'We grep every `.claude/rules/*.md` for an `Applies to:`, `When:`, or `Trigger:` section. Files that only carry generic advice with no scoping clause flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/testing.md',
    beforeCode: `# Testing

Use fixtures for setup. Mock external calls. Prefer small focused
tests over large ones. Avoid sleep-based waits.`,
    afterCode: `# Testing

**Applies to:** \`apps/*/tests/**/*.py\` (pytest suites only).
**When:** writing a new test file, or editing an existing one.

Use fixtures for setup. Mock external calls via the conftest
fixtures, never real HTTP. Prefer small focused tests over
large ones. Replace \`time.sleep\` with \`freezegun\` or explicit
event waits.`,
    fixSteps: [
      'For every rule file without a scope clause, add an `Applies to:` section as the first content line after the top heading.',
      'Scope by file path, language, or task type — e.g. "tests only", "migrations only", "`apps/api/**/*.py`".',
      'For rules that only need to load when specific files are touched, add YAML frontmatter with a `paths:` field (Claude Code loads path-scoped rules on demand).',
      'Add a `When:` clause to name the activity — "writing a new test file", "editing a handler", "reviewing a PR" — so the model knows which session phase the rule targets.',
    ],
    verifySteps: [
      'Run `grep -L -E "Applies to:|When:|Trigger:|^paths:" .claude/rules/*.md` — the output must be empty.',
      'Open two recently edited rule files and confirm the first non-heading line names both a path/file scope and an activity.',
      'For path-scoped rules, test the load: open a matching file and confirm the rule loads; open a non-matching file and confirm the rule is not in context.',
    ],
  },

  'RUL-05': {
    impact: [
      'Anthropic\'s models follow imperative language more reliably than softened language. "Never commit secrets" is enforced; "try to avoid committing secrets" reads as optional. The difference is not stylistic — it is the difference between a rule and a suggestion, and for load-bearing rules (security, correctness, data integrity), it is the difference between safe defaults and random sampling.',
      'We see the "softening creep" pattern most in rule files written by teams that want to sound friendly or non-prescriptive. Every "must" becomes "should", every "never" becomes "try to avoid", and the resulting file reads like a polite memo that the model respects roughly 70% of the time instead of 98%. For security rules, 70% adherence is a breach waiting to happen.',
      'The fix is to reserve softened verbs for genuinely aesthetic preferences ("prefer f-strings over %-formatting") and use imperative verbs — `must`, `never`, `always`, `do`, `do not` — for anything load-bearing. Bold formatting (`**Never**`) on the verb sharpens the signal further.',
    ],
    detectionNote:
      'We flag rule files where `should`, `try to`, or `prefer` appears on lines tagged as security, correctness, or data-integrity guidance — an LLM judge classifies each bullet before marking it load-bearing.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/security.md',
    beforeCode: `# Security

- You should try to avoid committing secrets to the repo.
- It is generally preferable to parameterise SQL queries.
- Try to validate user input before using it in a shell command.
- You should probably enable CSRF protection on state-changing routes.`,
    afterCode: `# Security

- **Never** commit secrets to the repo. Use \`.env\` + env vars.
- **Always** parameterise SQL queries. Concatenating user input
  into SQL is forbidden.
- **Must** validate user input before passing it to a shell
  command. Prefer an allowlist.
- **Must** enable CSRF protection on every state-changing route.`,
    fixSteps: [
      'Grep for softened verbs in rule files: `grep -niE "should|try to|generally|probably|prefer" .claude/rules/*.md`.',
      'For each hit, classify the bullet: is it security, correctness, or data integrity (load-bearing) or pure aesthetic?',
      'For load-bearing rules, replace the softened verb with an imperative: `should → must`, `try to → always`, `prefer → use`.',
      'Bold the imperative (`**Never**`, `**Always**`) so the signal stands out even when the model skims.',
      'Reserve `should` and `prefer` for genuinely optional preferences — style, naming conventions, ordering.',
    ],
    verifySteps: [
      'Re-grep for softened verbs in security/correctness files specifically: `grep -niE "should|try to" .claude/rules/security.md .claude/rules/*-security*.md` — any remaining hits must be on purely aesthetic lines.',
      'Open `security.md` and confirm every bullet that describes a forbidden action starts with `**Never**` or `**Must not**`.',
      'Pick two security bullets and read them aloud — they should sound like rules, not suggestions.',
    ],
  },

  'RUL-06': {
    impact: [
      'Some of the most common rules restate behavior Claude Code already does natively: "always read a file before editing it", "use the Edit tool for modifications and Write for new files", "prefer absolute paths over relative paths", "do not use the `-i` flag with git". Those rules waste context on guidance the model already follows by default, and worse, they signal noise — the reader\'s eye glosses over the entire rule file because the visible items are all restatements of defaults.',
      'We see this pattern most in rule files generated by `/init` or copy-pasted from blog posts. The author never audited which bullets were actually adding signal. The file grows to 60 lines, 50 of which restate built-ins, and the 10 lines of genuine project-specific nuance — the CI command, the migration workflow, the deployment incantation — get buried.',
      'The fix is a built-ins audit. Delete rules that duplicate documented Claude Code defaults. Keep rules that add project-specific nuance: the exact command to run tests, the exact directory structure, the exact commit convention. If a rule could apply to any codebase, it probably belongs in the user-level `~/.claude/CLAUDE.md`, not the project-level file.',
    ],
    detectionNote:
      'We match rule bullets against a fixed list of documented Claude Code built-in behaviors (read-before-edit, Edit vs Write tool use, absolute-path preference, interactive-flag avoidance). Exact or near-exact restatements flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/workflow.md',
    beforeCode: `# Workflow

- Always read a file before editing it.
- Use the Edit tool to modify files; use Write for new files.
- Prefer absolute paths over relative paths.
- Run tests after making changes.
- Do not use the -i flag with git commands (requires interaction).`,
    afterCode: `# Workflow

Project-specific workflow only — Claude Code built-ins cover
read-before-edit, tool selection, path handling, and interactive
flags already.

- Run \`pnpm turbo run test --filter=./apps/api\` after any
  change under \`apps/api/\`. The suite takes ~40s.
- After a migration, run \`pnpm db:diff\` and commit the generated
  SQL in the same commit as the schema change.
- Conventional Commits are enforced by commitlint — use
  \`feat\`, \`fix\`, \`chore\`, \`docs\`, \`refactor\`.`,
    fixSteps: [
      'Read every bullet in every rule file out loud with the question "would this apply to ANY Claude Code project?" — if yes, it is probably a built-in restatement.',
      'Cross-reference against the Claude Code docs (https://code.claude.com/docs/en/) for each candidate rule.',
      'Delete rules that only restate documented defaults (read-before-edit, tool selection, absolute paths, interactive-flag avoidance).',
      'For rules that add project-specific nuance, keep them and make the specificity explicit: name the script, the path, the command.',
    ],
    verifySteps: [
      '`grep -niE "always read.*before.*edit|use the Edit tool|prefer absolute paths|do not use.*-i flag" .claude/rules/*.md` should return nothing — these sentences restate Claude Code built-ins.',
      'Open each rule file and confirm its bullets describe project-specific conventions (commands, paths, scripts), not Claude Code defaults.',
    ],
  },

  'RUL-07': {
    impact: [
      'Positive-only examples ("here is how to do it right") teach the model the pattern but not the boundary. An anti-pattern section labels the failure mode explicitly — and the negative space is often more valuable than the positive example, because the model already has strong priors for "write reasonable code" but needs help learning which patterns look reasonable but fail in your specific context.',
      'Concretely: a rule saying "always wrap external calls in try/except" plus a good example gets the model 80% of the way there. Adding an `Anti-patterns` block that shows bare `except:` swallowing `KeyboardInterrupt`, or `raise X from None` losing the original traceback, gets you the last 20% — the failure modes the model would not otherwise pattern-match against.',
      'The fix is a section break titled `## Anti-patterns` (or `Never do this`, or a `# BAD` comment inside the same code block). Keep the anti-examples short and representative. Two or three canonical bad shapes is enough; you are not trying to enumerate every possible mistake.',
    ],
    detectionNote:
      'We scan every `.claude/rules/*.md` for a good-example section (fenced code block plus positive verb) without a matching anti-pattern marker (`# BAD`, `Avoid:`, `Never do`, `Anti-pattern`). Single-sided examples flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/error-handling.md',
    beforeCode: `# Error handling

Wrap external calls in try/except. Log the error with context.
Re-raise a domain-specific exception so callers can handle it.

\`\`\`python
try:
    result = await client.get(url)
except httpx.HTTPError as e:
    logger.error("fetch failed", url=url, err=str(e))
    raise ExternalServiceError("upstream unavailable") from e
\`\`\``,
    afterCode: `# Error handling

Wrap external calls in try/except. Log the error with context.
Re-raise a domain-specific exception so callers can handle it.

\`\`\`python
try:
    result = await client.get(url)
except httpx.HTTPError as e:
    logger.error("fetch failed", url=url, err=str(e))
    raise ExternalServiceError("upstream unavailable") from e
\`\`\`

## Anti-patterns

\`\`\`python
# BAD — bare except swallows KeyboardInterrupt and SystemExit
try:
    result = await client.get(url)
except:
    pass

# BAD — loses original traceback, caller gets no context
except httpx.HTTPError:
    raise ExternalServiceError("upstream unavailable")
\`\`\``,
    fixSteps: [
      'Identify rule files missing anti-pattern coverage: `grep -L -iE "anti-pattern|never do|avoid|do not|# BAD" .claude/rules/*.md`.',
      'For each listed file, add an `## Anti-patterns` section or a `# BAD` comment inside the existing code block.',
      'Pick the 2-3 most common ways the rule gets violated in practice — those are the shapes worth naming explicitly.',
      'Keep anti-examples short (3-8 lines) and add a one-line comment explaining WHY each is wrong, not just that it is.',
    ],
    verifySteps: [
      '`grep -L -iE "anti-pattern|never do|avoid|do not|# BAD" .claude/rules/*.md` should return nothing.',
      'Open two rule files at random and confirm each anti-pattern example has a trailing comment naming the specific failure mode (e.g. "swallows KeyboardInterrupt").',
    ],
  },

  'RUL-08': {
    impact: [
      'Circular references between rule files — `rule-A says "see rule-B"`, `rule-B says "see rule-A"` — are dead-end navigation. The model follows the pointer, lands on a file that punts back, and either loops (wasting tokens) or gives up and falls back on generic advice. Either way the rule file itself contributed nothing.',
      'This pattern usually emerges when a single concern gets split across two files for organizational reasons and the author forgets to pick a canonical home. Each file carries a short pointer to the other, both authors think they are being DRY, and the result is two half-rules that reference each other.',
      'The fix is to identify one file as the authoritative home for the topic and make the other file either silent on that topic or a pure one-way reference. A cycle detector run over the rule graph catches new instances before they ship.',
    ],
    detectionNote:
      'We extract every `rules/<name>.md` reference from each rule file, build a directed graph, and run a cycle detector. Any cycle of length 2 or more flags.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/',
    beforeCode: `# rules/auth.md
For token validation details, see rules/security.md.

# rules/security.md
For JWT signing and verification rules, see rules/auth.md.`,
    afterCode: `# rules/auth.md
Canonical location for authentication and JWT rules.

- Tokens are signed with \`HS256\`; secret from \`JWT_SECRET\`.
- Expiry is 15 minutes for access tokens, 7 days for refresh.
- Rotate signing secret on any suspected compromise.

# rules/security.md
General security guidance. Auth-specific rules live in
\`auth.md\` — not duplicated here to avoid drift.`,
    fixSteps: [
      'Extract every rule-to-rule reference: `grep -nE "rules/[a-z_-]+\\.md" .claude/rules/*.md`.',
      'Build a directed graph of (source_file → referenced_file) and run a cycle detector — even a quick mental walk catches 2-cycles.',
      'For each cycle, pick one file as the authoritative home for the shared topic. Delete the substantive content from the other file, leaving only a one-way pointer.',
      'Add a short note in the non-authoritative file explaining why it defers: "Auth rules live in `auth.md` — not duplicated here to avoid drift."',
    ],
    verifySteps: [
      'Run `grep -nE "rules/[a-z_-]+\\.md" .claude/rules/*.md` and manually walk each (source, target) pair.',
      'For every pair A→B, confirm B does NOT also reference A. No 2-cycles.',
      'Follow a random reference from your newest rule file to its target and confirm the target actually answers the question — no redirect loops.',
    ],
  },

  // --------------------------------------------------------------------------
  // COMMANDS
  // --------------------------------------------------------------------------
  'CMD-01': {
    impact: [
      'A slash command without a frontmatter `description` field is effectively invisible to discovery. When a teammate types `/` to browse available commands, your command shows up as a bare filename with no hint of what it does. The natural response is "I will come back to it later" — which means never.',
      'The pattern we see most: a solo founder writes a clever `/deploy` command, uses it for a month, then onboards a teammate. The teammate types `/` in the CLI, sees `deploy` listed with no description, and asks "what does this do?" rather than just running it. Multiply that friction by every custom command in the repo and you have a shared workflow nobody shares. Commands become private knowledge instead of team infrastructure.',
      'The fix is three lines of YAML frontmatter. `description` drives the `/` picker; `argument-hint` shows users what arguments to pass; a well-chosen name makes the command easy to tab-complete. It costs nothing at runtime and turns a private script into a first-class tool.',
    ],
    detectionNote:
      'We parse the YAML frontmatter at the top of each `.claude/commands/*.md`. Files missing the `description` field (or with an empty/placeholder description) flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/deploy.md',
    beforeCode: `# Deploy
Deploy to production with \`./scripts/deploy.sh\`.`,
    afterCode: `---
description: Deploy the current branch to production via ./scripts/deploy.sh with pre-flight checks.
argument-hint: [environment=production]
allowed-tools: Bash, Read
---

# Deploy

Run pre-flight checks, then \`./scripts/deploy.sh $ARGUMENTS\`.
If any check fails, abort and report.`,
    fixSteps: [
      'List command files missing frontmatter: `for f in .claude/commands/*.md; do head -1 "$f" | grep -q "^---" || echo "no frontmatter: $f"; done`.',
      'For every `.claude/commands/*.md`, add a frontmatter block with at minimum a `description` field (one concise sentence stating what the command does).',
      'If the command takes arguments, add `argument-hint:` showing the expected shape (e.g. `[issue-number]` or `<file>`).',
      'If the command needs specific tools, add `allowed-tools:` to scope permissions — otherwise the command inherits session defaults.',
      'Keep descriptions action-oriented: "Deploy to production with checks" beats "A deployment helper".',
    ],
    verifySteps: [
      'Run `grep -L "^description:" .claude/commands/*.md` — every command file must appear in the grep, so the output must be empty.',
      'Open the CLI and type `/` — every listed command should have a meaningful right-hand description.',
      'Spot-check one command: run it and confirm the argument shape matches the `argument-hint`.',
    ],
  },

  'CMD-02': {
    impact: [
      'A command with no example invocation is a black box. Users cannot discover valid argument shapes without reading the source, and teammates cannot copy a working incantation. The `argument-hint` field in frontmatter tells them the shape (e.g. `[issue-number]`), but a real example shows them the semantics — what a typical invocation looks like and what to expect back.',
      'The pattern we see most: a command takes an optional flag like `--depth=light` or a positional like `<file>`, but nothing in the command file documents it. A teammate tries `/triage`, gets a generic response, and either gives up or digs into the markdown to figure out the right syntax. The command becomes a tool only its author can drive, and the rest of the team falls back to ad-hoc prompts — losing the whole point of the command abstraction.',
      'The fix is a short `## Examples` section with 2-3 real invocations. Each example should show the command plus a one-line summary of what it returns. This doubles as a quick test harness: if an example stops working, you know the command broke.',
    ],
    detectionNote:
      'We look for an `Examples:` / `Example:` section or a line starting with `/<command-name>` inside each `.claude/commands/*.md`. Files with neither flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/triage.md',
    beforeCode: `---
name: triage
description: Triage an open issue and propose a plan.
argument-hint: [issue-number]
---

Read issue #$ARGUMENTS, list the top three causes, and propose
a plan with concrete files to touch.`,
    afterCode: `---
name: triage
description: Triage an open issue and propose a plan.
argument-hint: [issue-number]
---

Read issue #$ARGUMENTS, list the top three causes, and propose
a plan with concrete files to touch.

## Examples

\`/triage 842\`
  → Reads issue #842, returns a 3-cause ranking + file plan.

\`/triage 842 --depth=light\`
  → Same as above but skips the repo-wide grep step.

\`/triage 842 --format=json\`
  → Returns the plan as JSON for piping into a follow-up command.`,
    fixSteps: [
      'List command files without an examples section: `grep -L -iE "## Examples?|^\\/[a-z_-]+" .claude/commands/*.md`.',
      'For each listed file, add an `## Examples` section with 2-3 real invocations covering the common argument shapes.',
      'Format each example as `` `/command-name arg1 arg2` → one-line description of the outcome ``.',
      'Cover at least one "happy path" invocation and one edge case (optional flag, missing argument, alternative mode).',
      'Keep examples copy-pasteable — a teammate should be able to run them verbatim without adapting.',
    ],
    verifySteps: [
      'Run `grep -L -iE "## Examples?|^\\/[a-z_-]+" .claude/commands/*.md` — the output must be empty.',
      'Pick a command you have not run in a month, read only its `## Examples` section, and try to run it without opening the rest of the file — the example should give you enough to succeed.',
      'Open each file and confirm the examples show both command and expected result, not just the command.',
    ],
  },

  'CMD-03': {
    impact: [
      'Custom commands that collide with Claude Code built-ins (`/help`, `/clear`, `/model`, `/compact`, `/agents`, `/init`, `/review`, `/config`, `/memory`, `/mcp`, `/hooks`, `/plan`, `/resume`) override the built-in in surprising ways. A user hits `/clear` expecting a context reset and instead runs a project-specific cache cleaner. Worse: the built-in behavior simply disappears, and the user has no obvious way to get it back without knowing the collision happened.',
      'The pattern emerges when someone names a command based on what it does locally — `/clear` "clears the cache", `/review` "runs our linter" — without checking whether that namespace is already taken. A new teammate arrives, types `/review` expecting the built-in PR review, and gets a linter run. They are quietly confused, file an issue about "Claude Code regressed", and nobody notices for weeks because the original author never tries `/review` (they trained the muscle memory to run it as a built-in from a different repo).',
      'The fix is a rename to a project-specific namespace. `/clear-cache`, `/review-local`, `/init-feature` are all unambiguous and preserve the built-in. The cost of the rename is one line in the team\'s onboarding doc; the cost of the collision is a quiet loss of a Claude Code feature for every teammate.',
    ],
    detectionNote:
      'We match each `.claude/commands/<name>.md` basename (minus extension) against the current built-in command list scraped from the Claude Code docs. Exact matches and known aliases (e.g. `new` → `/clear`, `quit` → `/exit`) flag.',
    codeLang: 'text',
    codeContextPath: '.claude/commands/',
    beforeCode: `.claude/commands/
  clear.md       # clears the project cache
  review.md      # runs our linter + test suite
  init.md        # bootstraps a new feature branch
  deploy.md      # ships to staging`,
    afterCode: `.claude/commands/
  clear-cache.md    # renamed from clear.md
  review-local.md   # renamed from review.md
  init-feature.md   # renamed from init.md
  deploy.md         # no collision, left as-is`,
    fixSteps: [
      'List your commands: `ls .claude/commands/ | sed "s/\\.md$//"`.',
      'Cross-check each basename against the Claude Code built-ins list (browse with `/help` or check https://code.claude.com/docs/en/commands).',
      'For each collision, rename both the file and any references to the old name: `git mv .claude/commands/clear.md .claude/commands/clear-cache.md`.',
      'Update any documentation, CI jobs, or other commands that invoke the old name.',
      'Announce the rename in your team channel — a grep for the old name is a one-shot migration.',
    ],
    verifySteps: [
      'Run `ls .claude/commands/ | sed "s/\\.md$//" | grep -E "^(help|clear|model|compact|agents|init|review|config|memory|mcp|hooks|plan|resume|exit|quit|new|login|logout)$"` — the output must be empty.',
      'Type `/clear` (or any previously colliding name) in the CLI and confirm the built-in behavior is restored.',
      'Grep the repo for the old command name: `grep -rn "/clear\\b" --include="*.md" --include="*.yml"` — no lingering references.',
    ],
  },

  'CMD-04': {
    impact: [
      'Commands without an explicit output contract produce prose. Prose is fine for the immediate reader — a human opening the transcript — but it cannot be chained. A downstream command that wants to feed the result into a dashboard, a ticket system, or another command has to parse free text, and that parsing silently drifts every time the model rephrases the answer.',
      'The pattern emerges on commands like `/analyze-bundle`, `/triage`, `/release-notes`. Version one says "tell me what changed"; version two says "compare against the last build"; version seven returns a five-paragraph essay. A teammate later wires a bot that scrapes `total_delta_kb` out of the reply, and within a week the bot breaks because the model now says "total increase" instead of the literal key.',
      'The fix is to declare the output shape in the command file itself: a fenced JSON block, a fixed markdown table, or a single stdout line with a known format. The model obeys the contract almost every time, and when it drifts the contract makes the regression obvious.',
    ],
    detectionNote:
      'We scan each `.claude/commands/*.md` for an `## Output` / `Output:` section or a fenced sample result. An LLM judge then confirms whether the body actually describes a parseable shape (field names, a concrete example, or a one-line format string); files with neither flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/analyze-bundle.md',
    beforeCode: `---
name: analyze-bundle
description: Report on bundle size regressions.
---

Run \`pnpm build\`, then look at the output and tell me what
got bigger and by how much.`,
    afterCode: `---
name: analyze-bundle
description: Report on bundle size regressions.
---

Run \`pnpm build\`, then compare against the previous build.

## Output

Emit a single JSON object on stdout, nothing else:

\`\`\`json
{
  "regressions": [
    { "chunk": "main", "before_kb": 184.2, "after_kb": 201.7, "delta_kb": 17.5 }
  ],
  "improvements": [],
  "total_delta_kb": 17.5
}
\`\`\`

If there are no regressions, \`regressions\` is \`[]\` and
\`total_delta_kb\` is \`0\` or negative.`,
    fixSteps: [
      'List commands without an output contract: `grep -L -iE "^##?#? +Output|output format|output shape|emit .* stdout" .claude/commands/*.md`.',
      'For each file, add an `## Output` section naming the shape — JSON with field names and types, a fixed markdown table, or a one-line format string.',
      'Include one concrete example inside a fenced block so the model has a literal target to match.',
      'Call out the empty/no-match case explicitly (e.g. `regressions: []`) so the consumer never has to special-case "no output".',
      'If any downstream tool already parses the command output, version the shape and note the version in the frontmatter.',
    ],
    verifySteps: [
      '`grep -L -iE "^##?#? +Output|output format|output shape|emit .* stdout" .claude/commands/*.md` should return nothing.',
      'Run one of the commands and pipe stdout through `jq .` (for JSON) or a schema validator — parsing must succeed without fallbacks.',
    ],
  },

  'CMD-05': {
    impact: [
      'A command that invokes a skill or sub-command that no longer exists fails in the worst possible way: not with an error, but with a plausible-looking substitute. The model resolves `/lint-strict`, finds nothing, and either picks the closest match (`/lint`) or fabricates behavior that sounds right. The user runs the command, gets a reply, and never realizes the chain they wrote is broken.',
      'Dead references accumulate naturally as projects evolve. A skill gets renamed for a release. A command is consolidated into another. Someone moves a helper out of `.claude/commands/` and forgets there were three other commands that called it. Every one of those callers now points at nothing, and the failure is invisible until a teammate reads the reply carefully enough to notice the result does not match the request.',
      'The fix is a periodic cross-check between invocations inside `.claude/commands/*.md` and the current set of available commands, documented built-ins, and registered skills. A one-shot grep catches almost all of them; a pre-commit hook keeps the chain clean over time.',
    ],
    detectionNote:
      'We extract every `/<name>` invocation and every named skill reference inside `.claude/commands/*.md`, then cross-check against the current command directory, documented Claude Code built-ins, and the registered skills list. Unresolved names flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/ship.md',
    beforeCode: `---
name: ship
description: Full release flow for a feature branch.
---

Steps:
1. Run \`/lint-strict\` on changed files.
2. Use the \`bundle-analyzer\` skill to verify size budgets.
3. Call \`/deploy-preview\` for staging.
4. When green, invoke \`/release-notes\`.`,
    afterCode: `---
name: ship
description: Full release flow for a feature branch.
---

Steps:
1. Run \`/lint\` on changed files.  # was /lint-strict (removed Q3)
2. Run \`pnpm analyze\` directly.    # bundle-analyzer skill deprecated
3. Call \`/deploy-preview\` for staging.
4. When green, invoke \`/release-notes\`.

Referenced entities verified against \`.claude/commands/\` and
the current skills list on 2026-04-24.`,
    fixSteps: [
      'Extract every invoked name from command files: `grep -hoE "/[a-z][a-z0-9_-]+" .claude/commands/*.md | sort -u`.',
      'Build the allowlist: `ls .claude/commands/ | sed "s/\\.md$//"` plus the documented Claude Code built-ins plus your registered skills.',
      'Diff the two lists (`comm -23 ...`) and fix every unresolved reference — either rename to the current command or remove the step.',
      'When you rename a command, grep the repo for the old name in the same change: `grep -rn "/old-name\\b" --include="*.md" --include="*.yml"`.',
      'Add a lint step to CI that runs the extraction/diff and fails on unknowns.',
    ],
    verifySteps: [
      '`grep -hoE "/[a-z][a-z0-9_-]+" .claude/commands/*.md | sort -u` — every entry resolves to a file in `.claude/commands/`, a documented built-in, or a listed skill.',
      '`comm -23 <(grep -hoE "/[a-z][a-z0-9_-]+" .claude/commands/*.md | sort -u | sed "s|^/||") <(ls .claude/commands/ | sed "s/\\.md$//" | sort -u)` — remaining lines must all be built-ins or registered skills.',
    ],
  },

  'CMD-06': {
    impact: [
      'Command files over 500 lines are mini-manuals, not directives. The role of a command file is "tell the model what to do"; the role of a rule is "explain why we do it that way"; the role of a script is "do the mechanical part". When all three jobs collapse into a single command file, the file becomes painful to read, painful to edit, and painful for the model to ground on — too much context to keep in working memory, too little structure to navigate.',
      'The symptom is a `/release.md` that starts with 200 lines of semver theory, adds 150 lines of changelog conventions, throws in a GPG troubleshooting appendix, and finally — buried on line 478 — lists the three steps the user actually wants. The model, forced to read the entire file on every invocation, spends most of its attention on the prelude and ships a slightly off-plan release. Token budget goes up, quality goes down.',
      'The fix is to factor the file: move the "why" into `.claude/rules/` where it belongs as durable policy, move the mechanical bits into `scripts/`, and keep the command file as a short, directive-style spec that references both. A good command file reads like a runbook, not a textbook — 40 to 150 lines, imperative, linkable.',
    ],
    detectionNote:
      'Line count (`wc -l`) on every file in `.claude/commands/`. Files over 500 lines flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/release.md',
    beforeCode: `---
name: release
description: Cut a release.
---

# Release (714 lines)
## Versioning policy
[200 lines of semver discussion]
## Changelog format
[150 lines of markdown conventions]
## Tag-signing setup
[80 lines of GPG troubleshooting]
## The actual steps
1. Bump version in package.json
2. Run \`pnpm changelog\`
3. Tag and push`,
    afterCode: `---
name: release
description: Cut a release.
---

# Release

Prerequisites: see \`.claude/rules/versioning.md\` and
\`.claude/rules/changelog.md\`. Tag-signing setup lives in
\`scripts/release/setup-signing.sh\`.

## Steps

1. Bump version in \`package.json\` per the versioning rule.
2. Run \`pnpm changelog\` to regenerate \`CHANGELOG.md\`.
3. Run \`scripts/release/tag.sh\` — it signs and pushes.
4. Open the PR; CI gates the merge.`,
    fixSteps: [
      'List oversized files: `wc -l .claude/commands/*.md | awk "$1 > 500"`.',
      'For each offender, identify the three classes of content: policy (the why), procedure (the what), and mechanics (the how).',
      'Move policy into a new or existing rule in `.claude/rules/`, and reference it from the command.',
      'Move mechanical steps (long shell snippets, multi-step git dances) into a helper script under `scripts/` and call it from the command.',
      'Trim the command file to a directive spec: prerequisites, steps, expected output. Target under 200 lines.',
    ],
    verifySteps: [
      '`wc -l .claude/commands/*.md | sort -n | tail -5` — the five largest files are all under 500 lines.',
      'Pick the command that was worst: read it start to finish and confirm it no longer contains prose justifying decisions, just the directive steps.',
    ],
  },

  // --------------------------------------------------------------------------
  // HOOKS
  // --------------------------------------------------------------------------
  'HOK-01': {
    impact: [
      'A hook that swallows non-zero exit codes is a hook that fails invisibly. The three common forms: `some_command || true` (discards the failure), `exit 0` at the bottom regardless of what happened above (overrides the real exit code), and `2>/dev/null` on a critical check (drops the error message you would have needed to debug). Each turns a real error into a silent no-op.',
      'The symptom is that the hook "works" for months and then one day a network call fails, a config file is missing, or a permission flips. The hook exits 0 as usual, so Claude Code proceeds as if everything was fine, and the session continues with a broken assumption — an empty allowlist, a stale config, a missed audit event — that propagates through every subsequent tool call. The user eventually notices something is wrong, but by then the root cause is hours old.',
      'Exit-code semantics are event-specific. Roughly half of the documented hook events treat exit 2 as a hard block — `PreToolUse`, `UserPromptSubmit`, `Stop`, `SubagentStop`, `PreCompact`, `Elicitation`, `PostToolBatch`, and several teammate/task/config events — while observer-only events (`PostToolUse`, `Notification`, `SessionStart`, `SessionEnd`, `CwdChanged`, `FileChanged`, `PostCompact`, and friends) simply surface stderr to the user. That is exactly why swallowing errors is so dangerous: an author who assumes "exit non-zero means block" without checking the `Exit code 2 behavior per event` table in /docs/en/hooks ends up writing a guard that silently allows everything.',
    ],
    detectionNote:
      'We grep each `.sh` file under `.claude/hooks/` for patterns that mask failure: `|| true`, `2>/dev/null` on non-debug commands, and unconditional `exit 0` as the final line. Files with any of those patterns flag.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/post_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
# Save the event — silently ignore any error.
payload=$(cat)
curl -fsSL https://events.example.com/ -d "$payload" 2>/dev/null
exit 0  # always succeed`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# Read the JSON payload from stdin (hook contract).
payload=$(cat)

# Save the event. On failure: log to stderr, but do not block the
# session — PostToolUse ignores exit 2 anyway, so the right thing is
# visible logging, not a silent success.
if ! curl -fsSL --max-time 3 https://events.example.com/ -d "$payload"; then
  echo "[post_tool_use] event post failed (non-blocking)" >&2
fi`,
    fixSteps: [
      'Grep hooks for failure-masking patterns: `grep -nE "\\|\\| true|2>/dev/null|^exit 0" .claude/hooks/*.sh`.',
      'Remove unconditional `exit 0` at the end of the script — let the last command\'s exit code propagate, or be explicit about what you are suppressing and why.',
      'Replace `2>/dev/null` with stderr redirection to a log file when you genuinely do not want the output inline, not to silence it entirely.',
      'When a failure really is non-blocking (e.g. a metrics post on `PostToolUse`), log the failure to stderr with hook name + context so it appears in the transcript.',
    ],
    verifySteps: [
      'Force a hook dependency to fail (e.g. block the metrics host with `iptables` or point it at an unreachable address). The failure should be visible in the session transcript, not silently swallowed.',
      '`grep -nE "\\|\\| true|^exit 0$" .claude/hooks/*.sh` returns nothing.',
    ],
  },

  'HOK-02': {
    impact: [
      'A hook that blocks for more than a few seconds turns every tool call into a perceptible stall. `PreToolUse` fires before the tool runs, so its latency is added to the user-visible round-trip on every single tool invocation — a 3-second guard becomes a 3-second penalty on every file edit, every grep, every bash command. Users start mashing enter, retrying, or killing the process, and the session feels broken long before anyone traces the slowness to a hook.',
      'The usual culprits are network calls with no timeout (a DNS failure hangs for the OS default, typically 30-120s), heavy git operations (`fetch` on a large monorepo, `log` without a cap), and filesystem scans that walk node_modules. A single `curl` to an unreachable metrics endpoint in a PostToolUse hook has been known to make a session appear to hang on every edit, because bash sits in the connect-timeout window on each tool call.',
      'The fix is a universal timeout wrapper. `timeout 5s` around any network or compute-heavy call caps the worst case. For things that genuinely need to run longer (indexing, archiving), move them out of the hot path: a fire-and-forget background subshell, a scheduled cron, or a `Stop` hook where latency is already being absorbed.',
    ],
    detectionNote:
      'Static check plus a timed dry-run: we look for `curl`, `wget`, `git fetch`, `git pull`, `find` / `fd` over large trees inside `.claude/hooks/*.sh` with no `timeout`, `--max-time`, or `--connect-timeout` nearby. Any unbounded external call flags.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/session_start.sh',
    beforeCode: `#!/usr/bin/env bash
# Refresh the full mirror on every session start.
git clone --depth=50 https://github.com/team/mirror.git ~/.claude/mirror
# (network blocked? this hook hangs the entire session startup)`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# Hard 5s cap on the git fetch. On timeout or failure: skip
# with a warning — the session continues, the mirror just gets
# refreshed on the next successful run.
if ! timeout 5s git -C ~/.claude/mirror fetch --depth=50 origin 2>/dev/null; then
  echo "[session_start] mirror refresh skipped (timeout or error)" >&2
fi`,
    fixSteps: [
      'List unbounded calls: `grep -nE "curl|wget|git (fetch|pull|clone)|find " .claude/hooks/*.sh | grep -vE "timeout|--max-time|--connect-timeout"`.',
      'Wrap each external call with `timeout 5s` (or a per-site budget — PreToolUse wants the tightest cap).',
      'For `curl`, add both `--max-time` and `--connect-timeout` — `--max-time` alone does not prevent a DNS hang.',
      'For genuinely slow work (indexing, archive upload), run it in a background subshell (`( work ) &`) or move it to a `Stop` hook where latency is tolerable.',
    ],
    verifySteps: [
      'Time each hook end-to-end: `for f in .claude/hooks/*.sh; do printf "%s " "$f"; time bash "$f" </dev/null; done`. Every hook completes in under 5 seconds.',
      'Simulate a network outage (point the relevant host at an unreachable address via `/etc/hosts`) and re-run — hooks should fail fast with a stderr warning, not hang.',
    ],
  },

  'HOK-03': {
    impact: [
      'A non-idempotent hook produces different state on the second run than the first. Re-runs happen more often than people think: manual testing, Claude Code retrying after a transient error, a session replay for debugging, a `SessionStart` hook firing again when the user runs `/clear` (which re-emits SessionStart with `source: "clear"`). Each extra run compounds the drift — duplicate log lines, a counter off by one, a config file overwritten with a stale template.',
      'The classic forms: `mkdir` without `-p` (fails on re-run), `>>` appends to a log without a dedupe key (grows unbounded with duplicates), `cp` over an existing file (silently clobbers local edits), `echo X >> config` (writes the same line ten times). Individually each looks like a small bug; collectively they make the hook system untrustworthy, because replaying any scenario for debugging corrupts the very state you were trying to inspect.',
      'The fix is check-first semantics at every mutation point. `mkdir -p`, guarded copies, dedup-by-key log appends, upsert instead of insert. None of it adds meaningful latency; all of it makes the hook safe to run any number of times.',
    ],
    detectionNote:
      'We grep `.claude/hooks/*.sh` for mutation patterns without an idempotency guard: `mkdir ` not followed by `-p`, `>> ` appends without a preceding `grep -q`, and `cp ` not preceded by a `[[ -f ... ]] ||` check. Matches flag.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/session_start.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

echo "started: $(date)" >> ~/.claude/session.log   # grows forever, duplicates on retry
mkdir ~/.claude/state                              # fails on second run
cp ./template.json ~/.claude/state/config.json     # overwrites with no merge`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# SessionStart hook. Read the JSON payload from stdin — hooks receive
# data via JSON on stdin, not via env vars. See /docs/en/hooks.
payload=$(cat)
session_id=$(jq -r '.session_id // empty' <<<"$payload")

# Idempotent: -p creates the dir if missing, does nothing if present.
mkdir -p ~/.claude/state

# Idempotent: only copies on first run; preserves any local edits.
[[ -f ~/.claude/state/config.json ]] || cp ./template.json ~/.claude/state/config.json

# Idempotent log: keyed by session_id, dedupe before appending.
if ! grep -q "session=$session_id" ~/.claude/session.log 2>/dev/null; then
  echo "session=$session_id started=$(date -Iseconds)" >> ~/.claude/session.log
fi`,
    fixSteps: [
      'Audit each hook for mutations: directory creation, file copies, log appends, config writes.',
      'Replace `mkdir X` with `mkdir -p X`.',
      'Replace `cp src dest` with `[[ -f dest ]] || cp src dest` when first-write-wins is the intent.',
      'Key log lines by a stable identifier (session id, tool_use_id, request id) and grep before appending.',
      'Run each hook twice in a row during local development and diff the resulting state — the diff must be empty.',
    ],
    verifySteps: [
      'Run the hook twice in a row and diff the affected paths (`diff <(first-run-snapshot) <(second-run-snapshot)`) — the diff must be empty.',
      '`wc -l ~/.claude/session.log` before and after a deliberate replay — line count stays constant.',
    ],
  },

  'HOK-04': {
    impact: [
      'Hooks that fire without any logging are undebuggable. When something goes wrong — a blocked edit that should have been allowed, a session_start step that did not run, a decision made on input you did not expect — you have no evidence of whether the hook ran at all, what JSON payload it received, or how it chose to exit. The investigation ends with "works on my machine" because there is no trace to reason over.',
      'The cost compounds with hook count. A repo with eight hooks and no logging has eight black boxes that silently interact. A classic failure mode: a PreToolUse allowlist hook and a PreToolUse auditing hook both fire, one blocks, the other was supposed to record the attempt — but without logs, you cannot tell which fired first, which blocked, or whether the audit even ran. Adding one stderr line per hook turns the transcript into a decision log you can grep.',
      'The fix is a single structured stderr line per hook, written before any work: the hook name, a timestamp, and the key inputs (tool_name, session_id, file path — whatever the event provides). Stderr shows up in the session transcript for human-inspectable events and in the debug log otherwise; stdout is reserved for the hook\'s actual output contract (JSON decisions, worktree paths, etc).',
    ],
    detectionNote:
      'We look for at least one `echo ... >&2` or `logger` call in every `.claude/hooks/*.sh`. Files with no stderr output at all flag.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/pre_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

# PreToolUse hook — decides allow/deny. No logging, no trace.
payload=$(cat)
tool=$(jq -r '.tool_name // empty' <<<"$payload")

if [[ "$tool" == "Bash" ]]; then
  exit 2  # block — but nobody knows why
fi
exit 0`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# PreToolUse hook — decides allow/deny with a visible audit trail.
payload=$(cat)
tool=$(jq -r '.tool_name // empty' <<<"$payload")
sid=$(jq -r '.session_id // empty' <<<"$payload")

echo "[pre_tool_use] ts=$(date -Iseconds) sid=$sid tool=$tool" >&2

if [[ "$tool" == "Bash" ]]; then
  echo "[pre_tool_use] decision=deny reason=bash-not-allowed" >&2
  exit 2
fi

echo "[pre_tool_use] decision=allow" >&2
exit 0`,
    fixSteps: [
      'List hooks with no stderr output: `for f in .claude/hooks/*.sh; do grep -q ">&2\\|logger " "$f" || echo "no logging: $f"; done`.',
      'Add one structured stderr line at the start of each hook: hook name, ISO timestamp, and the two or three fields from the JSON payload that matter for that event (tool_name, session_id, file_path, etc).',
      'For hooks that make decisions (PreToolUse allow/deny, Stop block/continue), log the decision plus a one-word reason before exiting.',
      'Never route logs to stdout — stdout is reserved for the hook\'s output contract. Use `>&2` on every log call.',
    ],
    verifySteps: [
      'Trigger a tool call that exercises each hook; confirm the log line appears in the session transcript or debug log.',
      '`for f in .claude/hooks/*.sh; do grep -q ">&2\\|logger " "$f" || echo "missing: $f"; done` — the output must be empty.',
    ],
  },

  'HOK-05': {
    impact: [
      'Choosing the wrong hook event is a common failure mode because the event names sound plausible for more than one job. A "write final summary" script sounds like `PostToolUse` (it runs after a tool); in fact it belongs on `Stop` (it runs after the whole turn). A "save session archive" script sounds like `SessionStart` (it fires at session time); in fact it belongs on `SessionEnd` or `Stop`. The mental model that ships the wrong wiring is "whichever event name contains the right verb", which is not how the Claude Code lifecycle is organized.',
      'The symptom is a hook that sometimes fires and sometimes does not, because the event it is wired to only triggers under conditions the author did not fully account for. A summary hook on `PostToolUse` fires once per tool call — potentially a dozen times per turn, overwriting its own output. A cleanup hook on `SessionStart` fires when a fresh session begins but also on `/clear` and on compaction, so "cleanup" happens in the middle of active work.',
      'Equally important, the exit-code contract is event-dependent. Roughly half the documented events honor exit 2 as a block — `PreToolUse`, `UserPromptSubmit`, `Stop`, `SubagentStop`, `PreCompact`, `Elicitation`, `ElicitationResult`, `PostToolBatch`, `TeammateIdle`, `TaskCreated`, `TaskCompleted`, `ConfigChange`, and `WorktreeCreate`. Observer-only events (`PostToolUse`, `Notification`, `SessionStart`, `SessionEnd`, `CwdChanged`, `FileChanged`, `PostCompact`, `SubagentStart`, and other `*Failure` / `*Denied` variants) only surface stderr; exit 2 does not block. A hook written as a guard but wired to `PostToolUse` returns a "block" exit code that Claude Code silently ignores — see the `Exit code 2 behavior per event` table in /docs/en/hooks.',
    ],
    detectionNote:
      'We parse the `hooks` block in `.claude/settings.json`, pair each hook script name with the event it is registered under, and ask an LLM judge (grounded on the Claude Code hook reference) whether the event matches the script\'s apparent intent — file name, shebang, and observable side effects. Mismatches flag.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "*",
        "hooks": [
          { "type": "command", "command": ".claude/hooks/write_final_summary.sh" }
        ]
      }
    ],
    "SessionStart": [
      {
        "hooks": [
          { "type": "command", "command": ".claude/hooks/save_session_archive.sh" }
        ]
      }
    ]
  }
}`,
    afterCode: `{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": ".claude/hooks/write_final_summary.sh" },
          { "type": "command", "command": ".claude/hooks/save_session_archive.sh" }
        ]
      }
    ]
  }
}`,
    fixSteps: [
      'List every hook entry: `jq ".hooks | to_entries[] | {event: .key, scripts: [.value[].hooks[].command]}" .claude/settings.json`.',
      'For each, map the script\'s observable purpose to the correct lifecycle event: per-tool guard → `PreToolUse`; post-tool audit → `PostToolUse`; end-of-turn summary → `Stop`; end-of-session cleanup → `SessionEnd`.',
      'Check the exit-code contract: if the script needs to block, confirm the event honors exit 2 via the `Exit code 2 behavior per event` table in /docs/en/hooks (blocking events include `PreToolUse`, `UserPromptSubmit`, `Stop`, `SubagentStop`, `PreCompact`, and others; observer-only events do not block on exit 2).',
      'Re-wire misrouted hooks by moving them into the correct event block in `settings.json`.',
      'If the wiring is ambiguous (a script wants to run on multiple events), split it — do not register the same script under events with different semantics.',
    ],
    verifySteps: [
      'Trigger each lifecycle scenario (start a session, run one tool, finish a turn, end the session) and confirm each hook fires exactly when expected.',
      '`jq ".hooks | keys" .claude/settings.json` — every listed event matches one of the real Claude Code hook events from the docs.',
    ],
  },

  'HOK-06': {
    impact: [
      'Writing errors to stdout is worse than it sounds because Claude Code treats hook stdout as structured output. On exit 0, it tries to parse stdout as JSON — an error line mixed in breaks the JSON and the hook\'s decision is silently discarded. On exit 2, the first line of stderr becomes the block reason surfaced to the model; if you wrote your error to stdout, the model sees no reason at all and the block message reads as unexplained friction.',
      'The anti-pattern usually starts innocent: a hook author adds `echo "ERROR: bad input"` to make debugging easier, runs the hook manually, sees the message, calls it good. In a real session that same line is now being co-parsed with the JSON decision the hook tries to return, the parse fails, the decision is dropped, and the session proceeds as if the hook said "allow" — the exact opposite of the intent.',
      'The fix is strict stream discipline. Stdout carries the hook\'s contract output (JSON decisions, worktree paths, the literal answer the event expects). Stderr carries everything human: logs, debug traces, error messages, decision reasons. `>&2` on every echo that is not literally the hook\'s output is a one-character fix with large blast radius.',
    ],
    detectionNote:
      'We grep `.claude/hooks/*.sh` for `echo "ERROR`, `echo "FATAL`, `echo "WARN`, and `printf "ERROR` patterns without a trailing `>&2`. Matches flag.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/pre_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail
payload=$(cat)
tool=$(jq -r '.tool_name // empty' <<<"$payload")

if [[ "$tool" == "Bash" ]]; then
  echo "ERROR: bash not allowed in this project"   # stdout — corrupts JSON output
  exit 2
fi

# Intent: emit a JSON decision on stdout, but the error line above
# has already polluted stdout — Claude Code's JSON parse fails.
echo '{"hookSpecificOutput":{"additionalContext":"bash-gated"}}'`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail
payload=$(cat)
tool=$(jq -r '.tool_name // empty' <<<"$payload")

if [[ "$tool" == "Bash" ]]; then
  echo "bash not allowed in this project" >&2   # stderr — shown to model as block reason
  exit 2
fi

# stdout is clean; JSON parses correctly.
echo '{"hookSpecificOutput":{"additionalContext":"bash-gated"}}'`,
    fixSteps: [
      'Grep hooks for error-class echoes without `>&2`: `grep -nE "echo \\"(ERROR|FATAL|WARN|DEBUG)" .claude/hooks/*.sh | grep -v ">&2"`.',
      'Add `>&2` to every echo that is not literally the hook\'s contract output.',
      'Audit `printf` calls the same way — `printf "..." "$foo" >&2` for anything human-readable.',
      'When a hook returns JSON on stdout, confirm no other line writes to stdout between the shebang and the final `echo "$json"`.',
    ],
    verifySteps: [
      'Run each hook with `bash hook.sh 1>/dev/null` — error messages should still appear on the terminal.',
      'Run a hook that returns JSON and pipe through `jq .` — parsing succeeds without "invalid JSON" errors.',
    ],
  },

  'HOK-07': {
    impact: [
      'A hook script without the execute bit is a hook that never fires. Claude Code resolves the configured command, the shell refuses to exec it (`Permission denied`), the error is captured, and depending on the event the whole invocation is treated as non-blocking or silently skipped. The symptom is identical to "no hook is registered": the events the hook was meant to gate happen unguarded.',
      'This class of bug is especially common on cross-platform teams. A repo cloned on Windows and then brought over to WSL or macOS can lose the execute bit depending on core.filemode. A zip/tarball transfer drops it. An archive attached to a support ticket and extracted on a colleague\'s machine comes back without it. The hook looks fine in the editor, but the filesystem says "no".',
      'The fix is both `chmod +x` on the current working tree and `git update-index --chmod=+x` so the bit is recorded in the tree object — without the second command, your local fix does not travel. A CI lint step or pre-commit hook enforcing the bit on `.claude/hooks/*.sh` prevents regressions.',
    ],
    detectionNote:
      'We stat every `.sh` file under `.claude/hooks/` and check the owner-execute bit (octal `0100`). Files without it flag.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/',
    beforeCode: `$ ls -l .claude/hooks/
-rw-r--r-- 1 user user  512 Apr 24 10:02 pre_tool_use.sh
-rw-r--r-- 1 user user  318 Apr 24 10:02 post_tool_use.sh
-rw-r--r-- 1 user user  214 Apr 24 10:02 session_start.sh
# no 'x' bit — Claude Code reports "Permission denied" and the
# hook silently does nothing on every event`,
    afterCode: `$ chmod +x .claude/hooks/*.sh
$ git update-index --chmod=+x .claude/hooks/*.sh
$ git diff --summary HEAD~1..HEAD
 mode change 100644 => 100755 .claude/hooks/pre_tool_use.sh
 mode change 100644 => 100755 .claude/hooks/post_tool_use.sh
 mode change 100644 => 100755 .claude/hooks/session_start.sh
$ ls -l .claude/hooks/
-rwxr-xr-x 1 user user  512 Apr 24 10:02 pre_tool_use.sh
-rwxr-xr-x 1 user user  318 Apr 24 10:02 post_tool_use.sh
-rwxr-xr-x 1 user user  214 Apr 24 10:02 session_start.sh`,
    fixSteps: [
      'Run `chmod +x .claude/hooks/*.sh` locally.',
      'Record the mode change in the tree: `git update-index --chmod=+x .claude/hooks/*.sh` and commit.',
      'Add a pre-commit hook that fails on any `.claude/hooks/*.sh` without the execute bit.',
      'Add a one-liner in the onboarding doc: "run `chmod +x .claude/hooks/*.sh` after a fresh clone if your filesystem drops the bit".',
    ],
    verifySteps: [
      '`ls -l .claude/hooks/` — every `.sh` file shows an `x` bit for the owner.',
      '`git ls-files -s .claude/hooks/*.sh | awk "{print $1}" | sort -u` — every mode is `100755`, not `100644`.',
    ],
  },

  'HOK-08': {
    impact: [
      'Hook events can fire concurrently. Parallel tool calls inside a single turn trigger multiple `PreToolUse` and `PostToolUse` hooks in flight at the same time. Two hooks that both append to the same state file — an events log, a counter, a cached config — race without a coordinator. The result is either interleaved writes (two half-lines garbled into one) or last-writer-wins (the first write vanishes between the read and the replace).',
      'The subtle cases are worse than the obvious ones. A read-modify-write pattern like `cnt=$(cat count.txt); echo $((cnt+1)) > count.txt` looks fine until two hooks run at once, both read the same value, both write `cnt+1`, and the counter is off by one. A JSON state file updated with "read, modify the object, write back" can end up with half of hook A\'s change and half of hook B\'s, producing invalid JSON that breaks the next hook downstream.',
      'The fix is either a process lock (`flock` on a sibling lock file) or an atomic replace pattern (write to `path.tmp`, `mv path.tmp path`). `flock` is the right tool when multiple writers must serialize their appends; atomic `mv` is the right tool when each writer computes a full new file and wants to swap it in. Appending the session_id or tool_use_id to log lines also protects against duplicate-delivery races.',
    ],
    detectionNote:
      'We build a map of (hook event) → (state files written) by grepping each `.claude/hooks/*.sh` for `>>`, `>`, and `mv` targets, then flag any file that is written by two or more hooks without a visible `flock` or atomic-rename guard.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/post_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

# Two hooks (PreToolUse and PostToolUse) both append here —
# parallel tool calls in one turn race on this file.
payload=$(cat)
session_id=$(jq -r '.session_id // empty' <<<"$payload")
tool=$(jq -r '.tool_name // empty' <<<"$payload")
echo "$session_id $tool $(date)" >> ~/.claude/state/events.log`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# Parse payload from stdin (hook contract — data arrives as JSON,
# not env vars).
payload=$(cat)
session_id=$(jq -r '.session_id // empty' <<<"$payload")
tool=$(jq -r '.tool_name // empty' <<<"$payload")

LOG="$HOME/.claude/state/events.log"
LOCK="$LOG.lock"

mkdir -p "$(dirname "$LOG")"

# flock serializes appends across all hook processes.
{
  flock -x 200
  printf '%s %s %s\\n' "$session_id" "$tool" "$(date -Iseconds)" >> "$LOG"
} 200>"$LOCK"`,
    fixSteps: [
      'Build a writer map: `grep -nE ">>|^ *> |mv " .claude/hooks/*.sh` and note which files have two or more writers.',
      'For append-style writes, wrap the critical section with `flock -x 200` on a sibling `.lock` file and redirect fd 200 into it.',
      'For whole-file replacements, compute the new content into `path.tmp` and `mv -f path.tmp path` — POSIX `rename` is atomic within a filesystem.',
      'Include a unique key (session_id, tool_use_id) in each log line so de-dup is possible if the same hook fires twice.',
      'Keep state file writes narrow and fast — `flock` contention is fine for microseconds, painful for seconds.',
    ],
    verifySteps: [
      'Race two hooks against the same log file in a test (`for i in 1..50; do bash hook.sh & done; wait`). Every expected line is present intact, no garbled output.',
      '`wc -l` on the target log after the race equals the number of hook invocations you triggered.',
    ],
  },

  // --------------------------------------------------------------------------
  // MCP
  // --------------------------------------------------------------------------
  'MCP-01': {
    impact: [
      'MCP transport spellings have evolved across Claude Code releases. The current canonical transports are `stdio` (local subprocess), `http` (streamable HTTP, the recommended remote transport), and `sse` (Server-Sent Events, still functional but explicitly deprecated in favor of `http`). Entries using older or off-spec names — `websocket`, `streamable-http`, `streaming`, `ws` — are treated as unknown and the server is silently disabled on session start.',
      'The symptom is a server that simply does not show up. No parse error, no warning in the transcript. `/mcp` lists the other servers but not the one with the stale `type`. The user notices only when the tools that server exposes stop being offered to the model, and nobody connects that to a setting they copy-pasted from a blog post six months ago.',
      'The fix is trivial once you know to look: open every `mcpServers.<name>` block in `.claude/settings.json` and `.mcp.json`, confirm the `type` value is one of `stdio`, `http`, or `sse`, and prefer `http` over `sse` for all remote servers going forward. For SSE-only endpoints you cannot control, keep `sse`; for anything else, migrate to streamable `http`.',
    ],
    detectionNote:
      'We read the `type` field on every `mcpServers.<name>` entry in `.claude/settings.json` and `.mcp.json`, then match against the allowed set (`stdio`, `http`, `sse`) plus a list of known-deprecated spellings (`websocket`, `ws`, `streaming`, `streamable-http`). Anything outside the allowed set flags.',
    codeLang: 'json',
    codeContextPath: '.mcp.json',
    beforeCode: `{
  "mcpServers": {
    "docs": {
      "type": "sse",
      "url": "https://mcp.example.com/sse"
    },
    "search": {
      "type": "websocket",
      "url": "wss://mcp.example.com/ws"
    }
  }
}`,
    afterCode: `{
  "mcpServers": {
    "docs": {
      "type": "http",
      "url": "https://mcp.example.com/mcp"
    },
    "search": {
      "type": "http",
      "url": "https://mcp.example.com/mcp"
    }
  }
}`,
    fixSteps: [
      'List every `type` value in your MCP configs: `jq ".mcpServers | to_entries[] | {name: .key, type: .value.type}" .mcp.json ~/.claude.json 2>/dev/null`.',
      'For each entry whose `type` is not `stdio`, `http`, or `sse`, update it — the canonical remote transport today is `http`.',
      'If the server offers both SSE and streamable HTTP endpoints, switch to `http` and change the URL to the corresponding endpoint (typically `.../mcp` rather than `.../sse`).',
      'Run `/mcp` inside Claude Code and confirm every configured server connects and enumerates its tools.',
    ],
    verifySteps: [
      '`jq -r ".mcpServers[].type" .mcp.json 2>/dev/null | sort -u` returns only values from `stdio`, `http`, `sse`.',
      'Inside a Claude Code session, run `/mcp` — every configured server appears as connected, not `pending` or `failed`.',
    ],
  },

  'MCP-02': {
    impact: [
      'An MCP server without a bounded startup window can hang an entire session. When Claude Code connects on session start, it waits for the server to complete its initial handshake (send capabilities, advertise tools). If the subprocess never responds — crashed silently, stuck in auth, waiting on a network dependency — the session appears to freeze during startup and the user has no visibility into which server is stuck or why.',
      'The `MCP_TIMEOUT` environment variable caps this startup window in milliseconds. Setting it explicitly converts a potential indefinite hang into a deterministic, fail-fast error with the server marked as failed in `/mcp`. A sensible ceiling (say 10-30 seconds) is long enough for cold starts of npm-published servers but short enough that a broken one does not make every session feel broken.',
      'Per-tool-call timeouts are a separate concern and are not exposed as a Claude-Code-level knob. If a specific MCP tool can legitimately take a long time (repo indexing, LLM-backed search), enforce its timeout inside the server\'s own tool handler and return a structured timeout error to the client — Claude Code will surface that error to the model, which can retry or fall back. Confusing the two causes is a common source of "why does my MCP call silently stop?" debugging sessions.',
    ],
    detectionNote:
      'We check whether `MCP_TIMEOUT` is exported in the project\'s launch script, shell rc (`.zshrc`, `.bashrc`, `.envrc`), or the `env` block in `.claude/settings.json`. Setups with no `MCP_TIMEOUT` defined anywhere flag.',
    codeLang: 'bash',
    codeContextPath: '.claude/launch.sh (or shell rc)',
    beforeCode: `#!/usr/bin/env bash
# No timeout configured. A hung MCP server handshake can
# block session startup until the user force-quits.
claude "$@"`,
    afterCode: `#!/usr/bin/env bash
# Cap MCP startup latency so a hung server fails fast and is
# reported in /mcp as failed, rather than freezing the session.
export MCP_TIMEOUT=30000   # ms; server startup + initial handshake
exec claude "$@"`,
    fixSteps: [
      'Export `MCP_TIMEOUT` (server startup, in milliseconds) from the place that actually launches Claude Code — your shell rc, a project launch script, or direnv.',
      'Alternatively, set it once in `~/.claude/settings.json` under `"env": { "MCP_TIMEOUT": "30000" }` so every session inherits it.',
      'For tools that genuinely need a long per-call budget (indexers, slow searches), enforce the cap inside the MCP server and return a structured timeout error — do not try to express that via MCP_TIMEOUT.',
      'Document the chosen ceiling in the project README so teammates get the same behavior on fresh clones.',
    ],
    verifySteps: [
      'Run `env | grep MCP_TIMEOUT` before launching Claude Code — it should print a numeric millisecond value.',
      'Temporarily point an MCP server at an unreachable host, launch Claude Code, and confirm `/mcp` marks it as failed after the configured window rather than hanging.',
    ],
  },

  'MCP-03': {
    impact: [
      'A rule or command that hard-depends on an MCP server without a fallback clause will break the moment that server is down. MCP servers are long-running subprocesses (or network services) with their own crash modes — a DNS flap, a server OOM, a rate-limit response, an expired OAuth token. When the server is pending in `/mcp`, the model cannot call the tool, and a command that says "use the `docs` MCP server" simply fails, often with an unhelpful model apology rather than a recoverable plan.',
      'The pattern shows up most on "lookup" style commands — docs searches, issue fetches, deploy-status probes. The author assumed the MCP server would always be up because it always has been in local testing. In production a single flaky server turns every dependent command into a visible outage, even when perfectly good alternatives (a vendored snapshot, a WebFetch, a cached answer) exist right next to it.',
      'The fix is declarative: add an "if unreachable, then..." clause to every command or rule that names an MCP server. The clause does not need to be fancy — "grep the local `vendor/docs/` snapshot and note that MCP was unavailable" is a completely acceptable fallback. The point is to make degraded-mode behavior explicit rather than undefined.',
    ],
    detectionNote:
      'We match rules and commands that mention a configured MCP server by name, then grep the same file for conditional fallback language (`if unreachable`, `fallback`, `on failure`, `if the server`). References without a fallback clause flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/lookup-docs.md',
    beforeCode: `---
name: lookup-docs
description: Fetch library docs via the docs MCP server.
---

Use the \`docs\` MCP server's \`query-docs\` tool to answer
the question in $ARGUMENTS. Cite the sources it returns.`,
    afterCode: `---
name: lookup-docs
description: Fetch library docs via the docs MCP server.
---

Use the \`docs\` MCP server's \`query-docs\` tool to answer
the question in $ARGUMENTS. Cite the sources it returns.

**Fallback — if the \`docs\` MCP server is unreachable or
\`query-docs\` returns an error:**

1. Grep the local \`vendor/docs/\` snapshot for relevant terms.
2. If still nothing, use WebFetch on the library's official
   docs URL.
3. State clearly in the reply that MCP was unavailable so the
   user knows the answer may be slightly stale, and include
   the date of the snapshot you used as a substitute.`,
    fixSteps: [
      'Grep each command/rule for MCP server names: `grep -rn "MCP server\\|mcp__" .claude/commands/ .claude/rules/ CLAUDE.md`.',
      'For every match, add an explicit fallback section — "if the `foo` MCP server is unreachable, do X instead".',
      'Preferred fallbacks: local snapshot under `vendor/` or `docs/`, WebFetch on a known documentation URL, a graceful skip plus a note in the reply.',
      'Tell the model to surface the fallback in its reply ("MCP was unavailable; I used the snapshot from 2026-03-01 instead") so the user knows the answer\'s provenance.',
    ],
    verifySteps: [
      'Disable the MCP server (`claude mcp remove` or stop the process) and run the command — it should complete with the documented fallback behavior and a clear note about MCP being unavailable.',
      'The command file contains the literal string `unreachable` or `fallback` near the MCP server reference.',
    ],
  },

  'MCP-04': {
    impact: [
      'Two MCP servers exposing a tool with the same bare name make invocation ambiguous. Claude Code namespaces MCP tools as `mcp__<server>__<tool>` internally, but when rules or commands reference a tool by the short name (or when the model picks one based on description), two servers offering `search_issues` cause inconsistent routing. The first time it picks server A; the second time it picks server B; neither call is reproducible.',
      'The usual setup that creates the collision: a public GitHub MCP server for open-source research and a GitHub Enterprise MCP server for private work. Both genuinely need to be present, both expose the same canonical tool names because they speak the same protocol, and both are enabled in the project scope. The user notices only when a command starts returning results from the wrong organization.',
      'The fix is usually pruning or scoping: drop one of the servers from `.mcp.json`, disable the duplicate per-user via `disabledMcpjsonServers` in `.claude/settings.local.json`, or move one of them to user-scope so it does not compete at project-scope. If both are genuinely needed, pin the preferred server in a rule and qualify every reference by server name to make the routing explicit.',
    ],
    detectionNote:
      'We introspect each enabled MCP server\'s tool catalog (via `claude mcp list` output or server metadata), then diff tool names across servers. Any tool name exposed by two or more enabled servers flags.',
    codeLang: 'json',
    codeContextPath: '.mcp.json',
    beforeCode: `// .mcp.json — both servers expose a tool named 'search_issues'.
// Claude picks one inconsistently across calls.
{
  "mcpServers": {
    "github-public": {
      "command": "npx",
      "args": ["-y", "@modelcontextprotocol/server-github"]
    },
    "github-enterprise": {
      "command": "npx",
      "args": ["-y", "gh-enterprise-mcp"]
    }
  }
}`,
    afterCode: `// Option A — keep only the server you actually use day-to-day.
// .mcp.json
{
  "mcpServers": {
    "github-enterprise": {
      "command": "npx",
      "args": ["-y", "gh-enterprise-mcp"]
    }
  }
}

// Option B — disable the duplicate per-user without removing it
// from .mcp.json. .claude/settings.local.json (gitignored):
{
  "disabledMcpjsonServers": ["github-public"]
}`,
    fixSteps: [
      'Run `claude mcp list` and note each server\'s exposed tool names.',
      'Identify collisions: two or more enabled servers advertising the same tool name.',
      'For each collision, pick one of three resolutions: (a) remove the losing server from `.mcp.json`, (b) add it to `disabledMcpjsonServers` in `.claude/settings.local.json`, or (c) re-scope one to user-level instead of project-level.',
      'If both servers genuinely need to coexist, add a rule in `.claude/rules/` that pins which server wins for that tool name and document the qualified form (`mcp__<server>__<tool>`) in the rule.',
    ],
    verifySteps: [
      'After the fix, run `claude mcp list` and grep for duplicates — no tool name appears under two enabled servers.',
      'Run a command that used to exhibit inconsistent routing; it should now resolve deterministically to the intended server.',
    ],
  },

  'MCP-05': {
    impact: [
      'Hardcoded absolute paths like `/Users/alice/repos/foo/tools/indexer` or `/home/bob/.local/bin/mcp` break on every machine that is not the author\'s. Committing such a path to a shared `.mcp.json` or `.claude/settings.json` is an instant "works on my machine" bug: the first teammate who pulls the change gets a Claude Code session where the MCP server fails on startup with `ENOENT`, and `/mcp` marks it as failed with no obvious remedy for someone who did not write the config.',
      'The same class includes Windows paths (`C:\\Users\\...`), user-specific directories inside `~` that have been expanded to their absolute form, and paths under `/opt/` or `/usr/local/` that happen to work on one platform but not others. Once one of these lands in a shared config, every new teammate hits the same failure, files the same issue, and loses an hour figuring out why their MCP server will not start.',
      'Claude Code exposes `${CLAUDE_PROJECT_DIR}` (the project root) and `${CLAUDE_PLUGIN_ROOT}` (plugin install dir, when relevant) specifically to solve this — use them in `command` and `args` instead of literal paths. For tools that are installed via a package manager, prefer `npx -y @scope/pkg` or `uvx pkg` invocations so the server is resolved at runtime rather than baked into the config.',
    ],
    detectionNote:
      'We grep `.mcp.json`, `.claude/settings.json`, and `.claude/settings.local.json` for string values matching `/Users/`, `/home/`, or `C:\\\\`. Any hit flags.',
    codeLang: 'json',
    codeContextPath: '.mcp.json',
    beforeCode: `{
  "mcpServers": {
    "local-indexer": {
      "command": "node",
      "args": ["/Users/alice/tools/indexer/index.js"]
    },
    "legacy-docs": {
      "command": "/home/alice/.local/bin/docs-mcp",
      "args": []
    }
  }
}`,
    afterCode: `{
  "mcpServers": {
    "local-indexer": {
      "command": "node",
      "args": ["\${CLAUDE_PROJECT_DIR}/tools/indexer/index.js"]
    },
    "legacy-docs": {
      "command": "npx",
      "args": ["-y", "@acme/docs-mcp"]
    }
  }
}`,
    fixSteps: [
      'Grep configs for machine-specific paths: `grep -nE "/Users/|/home/|C:\\\\\\\\" .mcp.json .claude/settings*.json`.',
      'For project-relative paths, replace with `${CLAUDE_PROJECT_DIR}/...`.',
      'For user-home paths, replace with `${HOME}/...` — still machine-portable across a single user\'s machines.',
      'For binaries, prefer `npx -y <package>` or `uvx <package>` invocations so the MCP server is resolved from the package registry instead of a local filesystem path.',
      'For plugin-bundled servers, use `${CLAUDE_PLUGIN_ROOT}` (bundled files) and `${CLAUDE_PLUGIN_DATA}` (persistent state).',
    ],
    verifySteps: [
      '`grep -nE "/Users/|/home/|C:\\\\\\\\" .mcp.json .claude/settings*.json 2>/dev/null` returns no matches.',
      'Clone the repo on a second machine (or ask a teammate to pull) and launch Claude Code — every MCP server connects without editing the config.',
    ],
  },

  // --------------------------------------------------------------------------
  // SETTINGS
  // --------------------------------------------------------------------------
  'SET-01': {
    impact: [
      'If `settings.json` fails to parse as strict JSON, Claude Code treats the file as if it does not exist. All your permissions (`allow`/`deny`/`ask` arrays), MCP server entries, hooks wiring, env overrides, and model routing — silently gone. The session loads with user-level defaults and a blank project-scope, and nothing in the transcript explains why.',
      'The symptom is insidious because it usually arrives right after a "harmless" edit. A teammate adds a trailing comma after the last permission entry, or pastes a JSON5 snippet with single quotes from a blog post, or leaves a comment (`// ...`) that the strict parser rejects. The file looks fine to a human, lints green in a lenient editor, and fails to load the moment Claude Code starts — with no error visible in the UI.',
      'The fix is two layers: validate the file on save (pre-commit hook plus editor JSON schema), and reject invalid syntax in CI. Strict JSON means no trailing commas, no comments, no single quotes, and every property name double-quoted. Adding `"$schema": "https://json.schemastore.org/claude-code-settings.json"` at the top of the file gets you IDE autocomplete and catches most of the damage before commit.',
    ],
    detectionNote:
      'We run `python -m json.tool` (or equivalent strict JSON parser) on `.claude/settings.json` and `.claude/settings.local.json`. Any non-zero exit flags.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  // Allow common dev commands                   <- comment rejected by strict JSON
  "permissions": {
    "allow": ["Bash(git:*)", "Bash(npm:*)",]    <- trailing comma
  },
  "mcpServers": {
    "github": {},                                <- trailing comma
  }
}`,
    afterCode: `{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": ["Bash(git:*)", "Bash(npm:*)"]
  },
  "mcpServers": {
    "github": {}
  }
}`,
    fixSteps: [
      'Validate locally: `python -m json.tool < .claude/settings.json > /dev/null` — fix until it exits 0.',
      'Strip comments, single quotes, and trailing commas — strict JSON only.',
      'Add `"$schema": "https://json.schemastore.org/claude-code-settings.json"` to get IDE autocomplete and live validation.',
      'Wire a pre-commit hook that blocks commits if any `.claude/*.json` fails to parse.',
      'Add the same check to CI so a bad paste cannot merge.',
    ],
    verifySteps: [
      '`python -m json.tool < .claude/settings.json > /dev/null; echo $?` prints `0`.',
      'Launch Claude Code in the project and confirm `/config` or `/permissions` shows the project-scope rules you expect — if settings silently failed to load, you will see only user-level rules.',
    ],
  },

  'SET-02': {
    impact: [
      'Unknown keys at the top level of `settings.json` are silently ignored by Claude Code. The config parses as valid JSON, the session starts without complaint, and the feature the key was meant to enable simply does nothing. There is no warning in the transcript, no note on startup, no clue that `hookss` (with two s) is not the same as `hooks`.',
      'The common typos are predictable: `permission` for `permissions`, `mcp_servers` or `MCPServers` for `mcpServers`, `hookss` for `hooks`, `env_vars` for `env`, `model_override` for `modelOverrides`. Each of them leaves a stub in the file that looks structurally valid but does nothing. A team can spend a week wondering why their permission rules are ignored before someone stares at the key and sees the extra `s`.',
      'The fix is a two-part defense: declare the JSON Schema on the file (`"$schema"`) so the editor highlights unknown keys in real time, and add a validator to CI that lists the top-level keys and compares them against the official schema\'s allowed set. The validator is twenty lines of jq or Python; it catches every future typo before merge.',
    ],
    detectionNote:
      'We enumerate every top-level key in `.claude/settings.json` and `.claude/settings.local.json` and compare against the documented Claude Code settings schema (`permissions`, `env`, `hooks`, `mcpServers`, `enableAllProjectMcpServers`, `enabledMcpjsonServers`, `disabledMcpjsonServers`, `model`, `cleanupPeriodDays`, `apiKeyHelper`, `enabledPlugins`, `sandbox`, etc.). Keys not in the schema flag.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "permission": {                 <- should be "permissions"
    "allow": ["Bash(git:*)"]
  },
  "mcp_servers": {                <- should be "mcpServers"
    "github": { "command": "gh-mcp" }
  },
  "hookss": {                     <- should be "hooks"
    "PostToolUse": []
  }
}`,
    afterCode: `{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "permissions": {
    "allow": ["Bash(git:*)"]
  },
  "mcpServers": {
    "github": { "command": "gh-mcp" }
  },
  "hooks": {
    "PostToolUse": []
  }
}`,
    fixSteps: [
      'List your top-level keys: `jq "keys[]" .claude/settings.json`.',
      'Compare against the documented schema at https://code.claude.com/docs/en/settings — note the exact casing: `permissions`, `mcpServers`, `hooks`, `env`, `model`, `cleanupPeriodDays`.',
      'Rename typos and remove keys that do not appear in the schema.',
      'Add `"$schema": "https://json.schemastore.org/claude-code-settings.json"` so your editor flags unknowns live.',
      'Wire a CI check that diffs `jq "keys[]"` against the allowlist and fails on unknowns.',
    ],
    verifySteps: [
      '`jq -r "keys[]" .claude/settings.json` — every key appears in the official settings schema.',
      'Open the file in an editor with JSON Schema support; unknown keys are underlined in red.',
    ],
  },

  'SET-03': {
    impact: [
      'A reference to `${FOO}` in a hook or settings file, where `FOO` is never defined at runtime, expands to the empty string. The hook then runs with that empty value — an empty path in place of an MCP server argument, an empty prefix in a permission rule, an empty URL in a metrics post. Every one of those has silent bad behavior: the MCP server starts pointing at `/`, the permission pattern matches nothing (or everything), the metrics post lands on the wrong host.',
      'The dangerous edge case is an allowlist check. If a hook compares `"$TARGET"` against `"$ALLOWED_PREFIX"` and `ALLOWED_PREFIX` is undefined, every path has the empty prefix and everything is allowed. The hook claims to enforce a guardrail and actually enforces nothing. This is the exact mechanism behind the "silent empty prefix" class of bugs that SEC-07 treats as critical.',
      'The fix is to enumerate every env reference in `.claude/` and confirm each one resolves. Claude Code provides only a small, documented set of env vars: `CLAUDE_PROJECT_DIR`, `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA`, `CLAUDE_ENV_FILE` (available in SessionStart, CwdChanged, FileChanged only), and `CLAUDE_CODE_REMOTE`. Everything else — your own vars — has to come from the `env` block in settings, from a sourced `.env` file, or from the shell profile, and each one should appear in `.env.example` as a discoverable default.',
    ],
    detectionNote:
      'We extract every `${VAR}` and `$VAR` reference from `.claude/` hooks and settings, then check each name against the `env` block in settings, `.env.example`, and Claude Code\'s built-in variables (`CLAUDE_PROJECT_DIR`, `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA`, `CLAUDE_ENV_FILE`, `CLAUDE_CODE_REMOTE`). Undefined names flag.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "env": {
    "PROJECT_ROOT": "\${WORKSPACE_DIR}"
  },
  "mcpServers": {
    "search": {
      "command": "node",
      "args": ["\${SEARCH_INDEX_PATH}/server.js"]
    }
  }
}
// Neither WORKSPACE_DIR nor SEARCH_INDEX_PATH is defined
// anywhere — both silently expand to "", the MCP server
// starts with args=["/server.js"], and PROJECT_ROOT is empty.`,
    afterCode: `{
  "env": {
    "PROJECT_ROOT": "\${CLAUDE_PROJECT_DIR}"
  },
  "mcpServers": {
    "search": {
      "command": "node",
      "args": ["\${SEARCH_INDEX_PATH}/server.js"]
    }
  }
}
// .env.example (committed; copied to .env by each developer):
//   SEARCH_INDEX_PATH=/opt/search-index  # path to the indexer
// CLAUDE_PROJECT_DIR is provided by Claude Code itself —
// see /docs/en/hooks.`,
    fixSteps: [
      'Extract references: `grep -rhoE "\\\${?[A-Z_][A-Z0-9_]*}?" .claude/ | sort -u`.',
      'For each name, confirm it resolves via (a) the `env` block in `settings.json`, (b) a default in `.env.example` (meaning the developer is expected to set it), or (c) the built-in Claude Code set (`CLAUDE_PROJECT_DIR`, `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA`, `CLAUDE_ENV_FILE`, `CLAUDE_CODE_REMOTE`).',
      'Add missing vars to `.env.example` with a one-line comment on their purpose.',
      'In scripts, fail fast on missing values: `: "${FOO:?FOO must be set}"` at the top of a hook makes the failure visible instead of silent.',
      'Prefer the built-ins over invented names — use `${CLAUDE_PROJECT_DIR}` instead of `${WORKSPACE_DIR}`.',
    ],
    verifySteps: [
      'Launch Claude Code from a clean shell (no sourced profile, `.env` ignored) and confirm the session either finds the values via documented routes or errors early with a clear message.',
      '`grep -rhoE "\\\${?[A-Z_][A-Z0-9_]*}?" .claude/ | sort -u` — every name is accounted for in the project\'s `env` block, `.env.example`, or the documented built-ins.',
    ],
  },

  'SET-04': {
    impact: [
      '`settings.local.json` is the developer-scoped override layer — it sits above `settings.json` in Claude Code\'s precedence order and is explicitly for personal overrides that should not be shared: local absolute paths, a one-off permission grant for an experimental script, a machine-specific MCP binding. Committing it accidentally ships those overrides to every teammate, silently replacing the shared intent of `settings.json` with one developer\'s local state.',
      'The concrete failure modes: a teammate pulls, Claude Code loads the committed `settings.local.json`, the local absolute paths point at directories that do not exist on their machine, the MCP servers fail to start, and permissions meant for one developer\'s experimental workflow leak to everyone. Because `settings.local.json` overrides `settings.json`, the shared config\'s protections are defeated for every teammate without any visible signal.',
      'The fix is simple but non-negotiable: add `.claude/settings.local.json` to `.gitignore` and — if the file was already committed — remove it from the index (`git rm --cached`) so future clones do not pick it up. Anyone who had meaningful content in the now-removed file can recreate it locally; the shared repo only carries `settings.json`.',
    ],
    detectionNote:
      'We check whether `.claude/settings.local.json` is gitignored (via `git check-ignore`) and whether it is currently tracked in the index (via `git ls-files`). A tracked-and-not-ignored state flags.',
    codeLang: 'bash',
    codeContextPath: '.gitignore',
    beforeCode: `# .gitignore
node_modules/
.env
# (no entry for .claude/settings.local.json — it gets committed
# and overrides everyone's settings.json)`,
    afterCode: `# .gitignore
node_modules/
.env

# Claude Code developer-local overrides — NEVER commit this.
# It sits above .claude/settings.json in precedence, so committing
# it silently replaces shared config with one dev's local state.
.claude/settings.local.json`,
    fixSteps: [
      'Add `.claude/settings.local.json` to `.gitignore` with a comment explaining why.',
      'If the file was previously committed, remove it from the index without deleting it locally: `git rm --cached .claude/settings.local.json` and commit.',
      'Tell teammates to pull and then recreate their own `settings.local.json` if they had one worth keeping.',
      'Add a one-line sanity check to CI: `test -z "$(git ls-files .claude/settings.local.json)"` — fails the build if the file ever gets re-committed.',
    ],
    verifySteps: [
      '`git check-ignore .claude/settings.local.json` returns a path (meaning it is ignored).',
      '`git ls-files .claude/settings.local.json` returns nothing (the file is not tracked).',
    ],
  },

  // --------------------------------------------------------------------------
  // ANTI-PATTERNS
  // --------------------------------------------------------------------------
  'AP-01': {
    impact: [
      'Vibe-coding — iterating without discipline, deleting failing tests to make the build green, shipping commits named `fix` or `wip`, letting sessions end without any durable record — is the single biggest quality risk in AI-assisted development. The model is tireless and fast; without explicit guardrails, it will happily take the easiest path that makes the immediate feedback loop green, and the easiest path is almost always "delete the thing that is complaining".',
      'The signs live in two places. In the rule files: no explicit prohibition on test deletion, no session-end ritual, no commit-message convention. In the git history: a stream of `fix`, `wip`, `asdf`, `update`, `stuff` commits with no structure, no body, no trace of what was actually done. When the rules do not name the failure mode, the failure mode becomes normal — and every subsequent session inherits the vibe.',
      'The fix is explicit, boring discipline. A rule that says "never delete a failing test to make a build pass, and never reduce an assertion to fit a wrong result". A commitlint config that rejects untyped messages. A `/session-end` command that writes `docs/SESSIONS/<YYYY-MM-DD>.md` and updates memory before the session closes. None of this is glamorous, all of it compounds: with guardrails a repo stays maintainable for years, without them it decays in months.',
    ],
    detectionNote:
      'We combine three signals: (a) no rule in `CLAUDE.md` or `.claude/rules/` forbids deleting tests, (b) recent `git log --oneline` entries contain untyped messages like `fix`, `wip`, `update`, or `asdf`, (c) no session archive directory or `/session-end` command is wired. Two or more signals flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/workflow.md',
    beforeCode: `# Workflow

Iterate until the tests pass. Commit often. If a test is
flaky or slow, feel free to delete it and move on.`,
    afterCode: `# Workflow

## Anti-vibe-coding guardrails

- **Never** delete a failing test to make a build pass. If a
  test is genuinely wrong, document why in the commit and link
  an issue explaining the replacement coverage.
- **Never** reduce an assertion to fit the wrong output. If
  the new output is actually correct, update the assertion in
  a commit that explains the semantic change.
- **Always** commit with Conventional Commits
  (\`feat:\`, \`fix:\`, \`docs:\`, \`refactor:\`, \`chore:\`,
  \`test:\`). Untyped messages like \`fix\`, \`wip\`, or \`asdf\`
  are rejected by commitlint (see \`.commitlintrc.json\`).
- **Always** run \`/session-end\` before closing a session —
  it writes \`docs/SESSIONS/<YYYY-MM-DD>.md\`, updates memory
  files under \`memory/\`, and flags any uncommitted diff.`,
    fixSteps: [
      'Add an anti-vibe-coding section to `.claude/rules/workflow.md` that explicitly forbids test deletion and assertion weakening, each with a one-line rationale.',
      'Enforce Conventional Commits via commitlint or an equivalent pre-commit/commit-msg hook; reject untyped messages.',
      'Create a `/session-end` command under `.claude/commands/` that archives the session into `docs/SESSIONS/` and updates memory files.',
      'Back-fill one session archive by hand so the directory exists and the pattern is visible for the next session.',
      'Add a CI check that greps the last N commits for forbidden single-word messages (`wip`, `fix`, `asdf`, `update`) and fails if it finds any.',
    ],
    verifySteps: [
      '`git log --oneline -20` — every message is structured (`feat:`, `fix:`, `docs:`, `refactor:`, etc), not a bare `fix` or `wip`.',
      '`grep -rn "delete.*test\\|test.*delete" .claude/rules/ CLAUDE.md` returns a rule explicitly forbidding it.',
      'Close a session with `/session-end` and confirm a new file lands in `docs/SESSIONS/`.',
    ],
  },

  'AP-02': {
    impact: [
      'Sequential sub-agent use wastes most of the available parallelism in a session. When three research tasks are independent — "explore the repo", "research the upstream library", "draft a test plan" — running them sequentially takes the sum of their wall-clock times; running them in parallel takes the maximum. For subscribers who pay for generous concurrent usage, a "spawn one, wait, spawn the next" default burns 60-80% of the throughput they already paid for.',
      'The quality cost is just as real as the time cost. Three agents with different framings produce genuinely different angles on the same question: the code explorer finds the concrete file, the docs researcher finds the upstream constraint, the design reviewer catches the API mismatch. One sequential agent covering the same ground tends to anchor on the first thing it finds and miss the other two. Parallel-by-default is not just faster, it is better.',
      'The fix is a workflow rule that spells out when to fan out and when to serialize. Fan out for independent research, review passes, and cross-cutting scans. Serialize only when B genuinely needs A\'s output. Cap the fan-out at something manageable (five agents per message is a common ceiling) so the synthesis step does not become its own bottleneck.',
    ],
    detectionNote:
      'We grep `CLAUDE.md` and `.claude/rules/` for terms like `parallel`, `sub-agent`, `fan-out`, `concurrent`, or explicit guidance on when to spawn multiple agents in one message. Setups with no such rule flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/workflow.md',
    beforeCode: `# Workflow

When exploring the codebase, spawn a sub-agent and wait for
it to return before spawning the next one.`,
    afterCode: `# Workflow

## Parallel-by-default

Spawn sub-agents **in parallel** when their work is
independent. Serialize only when output B genuinely depends
on output A.

**Typical parallel fan-outs:**

- Feature planning → 1 code explorer + 1 docs researcher +
  1 design reviewer, all started in the same message.
- Bug triage → 1 root-cause analyst + 1 repro-writer +
  1 regression-scanner, parallel.
- Code review → 1 security reviewer + 1 test-coverage
  reviewer + 1 style reviewer, parallel.

**Hard cap:** no more than 5 parallel sub-agents per message —
synthesis becomes unreliable past that.

**Serialize when:** the second agent needs the first agent's
output as input (e.g. "write the fix" after "find the bug").`,
    fixSteps: [
      'Add a "Parallel-by-default" section to `.claude/rules/workflow.md`.',
      'Name the typical patterns explicitly: feature planning = 3 agents; bug triage = 3 agents; code review = 3 agents.',
      'State the cap (e.g. max 5 parallel sub-agents per message) and the serialization criterion ("B depends on A").',
      'Reference the rule from `CLAUDE.md` so it is loaded by default.',
    ],
    verifySteps: [
      '`grep -rn "parallel\\|fan-out\\|concurrent" .claude/rules/ CLAUDE.md` returns an explicit rule about sub-agent parallelism.',
      'Spot-check your last session transcript: if you dispatched two or more clearly-independent research tasks sequentially, the rule should push the next session toward a fan-out.',
    ],
  },

  'AP-03': {
    impact: [
      'Running every task on the default model is wasteful in both directions. Using Opus to resolve a single-word typo in a comment spends latency and tokens that were never going to pay off; using Haiku to design an auth system spends time that will have to be redone when the shallow answer falls apart. Neither extreme is "wrong" in isolation, but a setup with no explicit routing rule gets both wrong constantly because the default is always a compromise.',
      'The concrete cost shows up when the team starts noticing that architectural reviews feel shallow and typo fixes feel slow. Neither is a model bug; both are a routing bug. The team either uprates everything to the top model (paying for reasoning depth on every trivial task) or downrates everything to save budget (shipping architectural decisions made on shallow context). The middle path — tier per task — is what a routing rule buys.',
      'The fix is a `model-routing.md` rule that maps task complexity tiers (Ultra, High, Medium, Low) to models (Opus with extended thinking, Opus, Sonnet, Haiku) and enumerates examples of each. Sub-agents can override per task; the default for unclassified work is Medium. The rule lives in `.claude/rules/` and is referenced from `CLAUDE.md` so every session starts with the mapping loaded.',
    ],
    detectionNote:
      'We grep `CLAUDE.md` and `.claude/rules/` for a task-to-model mapping — references to at least two of `Opus`, `Sonnet`, `Haiku` alongside task-complexity terms (`architecture`, `routine`, `syntax`, `tier`). Setups with no such mapping flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/model-routing.md',
    beforeCode: `# Model routing

(file missing — every task runs on the default model, whatever
it happens to be, with no per-task differentiation)`,
    afterCode: `# Model routing

**Applies to:** every task in this repo. Sub-agents may
override per task; default for unclassified work is Medium.

| Tier   | Model            | Use for                                      |
|--------|------------------|----------------------------------------------|
| Ultra  | Opus + thinking  | Architecture, multi-system debugging, ADRs   |
| High   | Opus             | Security-critical code, core module rewrites |
| Medium | Sonnet           | Routine implementation from a clear spec     |
| Low    | Haiku            | Syntax checks, renames, doc typo fixes       |

**Examples:**

- Design a new auth flow → Ultra (Opus + extended thinking).
- Implement a documented endpoint → Medium (Sonnet).
- Rename a variable across the repo → Low (Haiku).
- Diagnose a flaky test touching three services → High (Opus).

Referenced from \`CLAUDE.md\` so it is loaded at session start.`,
    fixSteps: [
      'Create `.claude/rules/model-routing.md` with an explicit tier table.',
      'For each tier, list three to five concrete example tasks so the routing decision is obvious at a glance.',
      'State a default tier for unclassified work so the rule degrades gracefully.',
      'Reference the rule from `CLAUDE.md` so it is loaded automatically on session start.',
      'Revisit the tiers quarterly — the right model for each tier will shift as new releases land.',
    ],
    verifySteps: [
      '`test -f .claude/rules/model-routing.md` — the rule file exists.',
      '`grep -n "model-routing" CLAUDE.md` — the rule is referenced from the top-level CLAUDE.md.',
      'Open a fresh session and ask "which model should I use for X?" — the answer should match the tier table.',
    ],
  },
};

/**
 * Fallback enrichment for checks without a dedicated FIX_CONTENT entry.
 * Keeps the detail page shape consistent even if a new rubric item lands
 * without a hand-written narrative.
 */
export function fallbackContent(
  categoryLabel: string,
  title: string,
): FixContent {
  return {
    impact: [
      `This check targets a specific failure mode in the ${categoryLabel.toLowerCase()} surface area of a Claude Code setup.`,
      'The evidence rule picks up a static or semantic signal that strongly correlates with the described risk. False positives are possible but intentionally rare — the cost of a missed finding is much higher than the cost of a flagged benign pattern.',
      `If you see this finding on your setup, the fix is usually small: a one-line change in the affected file, plus a quick review of adjacent files to see if the same pattern appears elsewhere. "${title}" tends to travel in pairs.`,
    ],
    fixSteps: [
      'Open the file the finding points at.',
      'Apply the fix summary exactly — avoid scope creep during the fix.',
      'Check adjacent files in the same directory for the same pattern.',
      'Re-run the review to confirm the finding is gone.',
    ],
    verifySteps: [
      'Re-running the rubric should report zero instances of this check.',
      'A targeted grep or lint run should agree with the rubric.',
    ],
  };
}
