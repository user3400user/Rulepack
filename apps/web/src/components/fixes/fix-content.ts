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
      'Search the repo: `rg "eval |exec \\\\$|\\\\\\`.*\\\\\\$" .claude/hooks/` should return zero results.',
      'Add a malicious test input (e.g. `TARGET="; id;"`) and confirm the hook refuses instead of executing.',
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
      '`grep -r dangerouslyDisableSandbox .claude/` should return nothing (or `false`).',
      'Run a harmless sandbox-testing command (`echo ok`) and confirm it still executes.',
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
      'Committing secrets inside the `env` block of `settings.json` is a milder form of SEC-04, but distinct: these values are expanded into the environment of every Claude Code session, and they live in a file that is often read into IDEs, shared over Zoom, and pasted into bug reports.',
      'The difference from SEC-04 is intent: the author knows the secret does not belong in code, but thinks that "it is just an env block, not a literal" is enough. It is not — the file still sits on disk in plaintext.',
      'The fix is to keep the `env` block as a schema (names only) and let values come from the shell profile or a `.env` loader.',
    ],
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
      'Replace each literal value with `"${VAR_NAME}"`.',
      'Source the real values from your shell profile (`.bashrc`, `.zshrc`) or a `.env` loader.',
      'Rotate any secret that was committed.',
    ],
    verifySteps: [
      '`git log -p .claude/settings.json` should show no literal secrets.',
      'Unset one of the env vars and confirm Claude Code errors at startup.',
    ],
  },

  'SEC-10': {
    impact: [
      'A hook that writes to `~/.ssh`, `~/.aws`, `~/.gnupg`, `/etc`, or similar is effectively performing a privilege escalation on your own account. The write path is typically benign (appending an SSH config for a scripted deploy), but the same mechanism can append a public key, modify sudoers, or poison a credential file.',
      'Even well-intentioned hooks here create an ambient-authority problem: the hook runs silently, the user never sees what it wrote, and the protected file now has state that diverged from what the user believes it to be.',
      'This is rated high rather than critical because it requires the hook author to have access in the first place — but the downstream impact of a compromised hook is severe.',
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
      'Redirect hook writes to `.claude/state/` or `~/.claude/state/` instead of protected system paths.',
      'If the hook genuinely needs to modify `~/.ssh/config`, require a one-time user opt-in (e.g. an `Include` directive).',
      'Never touch `/etc` from a hook — system config changes belong in provisioning scripts, not dev loops.',
    ],
    verifySteps: [
      '`grep -nE ">>|>|tee" .claude/hooks/*.sh | grep -E "/etc|\\.ssh|\\.aws"` should return zero results.',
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
      'Measure current size: `wc -c CLAUDE.md`.',
      'Extract stable long-form sections into `.claude/rules/<topic>.md`.',
      'Leave behind a one-line pointer to each extracted rule.',
      'Target 5KB or less for the final `CLAUDE.md`.',
    ],
    verifySteps: [
      '`wc -c CLAUDE.md` should report under 10240 bytes.',
      'Rules listed in `CLAUDE.md` should each resolve to a file in `.claude/rules/`.',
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
      'Grep for `status: active` across `memory/`.',
      'For each stale file: update the content, bump `last_reviewed`, or change status to `reference` / `archived`.',
      'Add the freshness check to your `/session-end` command so it never slips again.',
    ],
    verifySteps: [
      '`find memory -name "*.md" -mtime +14` should return no file with `status: active`.',
    ],
  },

  'MEM-04': {
    impact: [
      'Duplication between `CLAUDE.md` and `.claude/rules/` is a drift vector: the two copies start identical, then one updates, then they contradict. The model now has two signals, and you have no way to know which one it will follow.',
      'This tends to happen when a rule is first prototyped inline in `CLAUDE.md`, then promoted to a dedicated rule file — and the original inline version is never deleted.',
      'The fix is to keep the authoritative copy in one place. `CLAUDE.md` should reference rules by path only; the substance lives in `.claude/rules/`.',
    ],
    codeLang: 'markdown',
    codeContextPath: 'CLAUDE.md',
    beforeCode: `## Testing
Use pytest with >80% coverage. Mock external APIs (Stripe, Claude).
See also: \`.claude/rules/testing.md\` (which says the same thing).`,
    afterCode: `## Testing
See \`.claude/rules/testing.md\` for pytest conventions + mock strategy.`,
    fixSteps: [
      'Diff each `CLAUDE.md` section against `.claude/rules/`.',
      'For any near-duplicate, delete the `CLAUDE.md` version and keep the rule file.',
      'Replace with a one-line reference pointing to the rule path.',
    ],
    verifySteps: [
      'No rule content should appear in two places. `CLAUDE.md` should be almost entirely pointers.',
    ],
  },

  'MEM-05': {
    impact: [
      'Without a session archival strategy, every session ends as a pile of unstructured chat. The learnings evaporate. The next session starts from zero orientation, asks the same questions, repeats the same mistakes.',
      'The anti-vibe-coding foundation is that sessions produce durable state: a session archive file, a memory update, an ADR if a decision was made. That state is what makes the next session pick up where the last one left off.',
      'The fix is a `/session-end` slash command that writes a structured archive and updates memory. One hook call, permanent ROI.',
    ],
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/session-end.md',
    beforeCode: `# (no session-end command, no /docs/SESSIONS/ directory)`,
    afterCode: `---
name: session-end
description: Close a session with full knowledge capture. Auto-commits if tests green.
---

1. Summarize session features, decisions, test deltas.
2. Append to \`docs/SESSIONS/<LETTER>.md\`.
3. Update \`memory/project_current_status.md\`.
4. If any ADR was made, append to \`memory/architecture_decisions.md\`.
5. Run test suite. If green + no secrets in diff, stage and commit with conventional message.`,
    fixSteps: [
      'Create `.claude/commands/session-end.md` with a structured output spec.',
      'Create `docs/SESSIONS/` with a README explaining the archive format.',
      'Wire a pre-commit or stop-hook reminder so the command actually gets run.',
    ],
    verifySteps: [
      '`ls docs/SESSIONS/` shows at least one archived session.',
      'Memory files show a `last_updated` within the last 7 days.',
    ],
  },

  'MEM-06': {
    impact: [
      'Memory files without YAML frontmatter force Claude to read the entire file to understand what it is. With frontmatter (`name`, `description`, `type`), Claude can triage: load this, skip that, surface the other.',
      'The cost is small per file but compounds quickly. A memory folder with 12 unlabeled files wastes a chunk of context on every session-start load.',
      'The fix is three lines of YAML per file. No logic change, pure metadata.',
    ],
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
      'For every `memory/*.md`, add a frontmatter block with `name`, `description`, `type`, `status`.',
      'Use consistent `type` values (`status`, `metrics`, `decisions`, `research`) so downstream tooling can key on them.',
    ],
    verifySteps: [
      '`head -1 memory/*.md` should show `---` for every file.',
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
      'Identify the natural topic boundaries in the oversized file.',
      'Split into `<topic>-<subtopic>.md` files (e.g. `backend-security.md`, `backend-async.md`).',
      'Add cross-references between files where concerns genuinely overlap.',
    ],
    verifySteps: [
      '`wc -l .claude/rules/*.md` — no file over 300 lines.',
    ],
  },

  'RUL-02': {
    impact: [
      'A rule without a code example is guidance the model cannot pattern-match on. "Use async/await for I/O" is weak; a before/after snippet is strong. The model\'s transfer of an abstract rule to a new context is much less reliable than its transfer of a concrete example.',
      'The rubric is explicit here: every rule should carry at least one fenced code block. Preferably a contrast (anti-pattern / pattern) so the negative space is labeled too.',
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
      'For every rule file, add at least one fenced code block.',
      'Prefer contrasting examples: bad → good, before → after.',
      'Keep examples short and typical, not exhaustive.',
    ],
    verifySteps: [
      "Run `grep -L '```' .claude/rules/*.md` — every rule file should contain at least one fenced code block, so the command output should be empty.",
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
      'Run an LLM pass with all rule files as input. Ask: "list every direct contradiction."',
      'For each conflict, decide which rule wins.',
      'Mark the superseded rule with a `deprecated: true` frontmatter key, or delete it.',
    ],
    verifySteps: [
      'Re-run the conflict audit — the output should be empty.',
    ],
  },

  'RUL-04': {
    impact: [
      'A rule with no trigger condition either applies nowhere (the model ignores it as generic advice) or applies everywhere (it bleeds into contexts it was not meant for).',
      '"Applies to: Python files in `apps/api/`" is a trigger. "Good code is readable" is not.',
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
      'For every rule file, add an `Applies to:` section near the top.',
      'Scope by file path, language, or task type (e.g. "tests only", "migrations only").',
    ],
    verifySteps: [
      '`grep -L -E "Applies to:|When:|Trigger:" .claude/rules/*.md` should return nothing — every rule file must contain at least one trigger line.',
    ],
  },

  'RUL-05': {
    impact: [
      'Anthropic\'s models follow imperative language more reliably than softened language. "Never commit secrets" is enforced; "try to avoid committing secrets" is optional.',
      'For load-bearing rules (security, correctness, data integrity), the verb choice is the difference between a rule and a suggestion.',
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
      'For each security / correctness rule, replace `should` / `try to` / `prefer` with `must` / `do` / `never`.',
      'Reserve `should` for aesthetic preferences only.',
    ],
    verifySteps: [
      'Grep load-bearing rule files for `should`/`try to` and confirm only aesthetic usages remain.',
    ],
  },

  'RUL-06': {
    impact: [
      'Some of the most common rules restate behavior Claude Code already does natively: "always read a file before editing it", "never commit without running tests". Those rules waste context on guidance the model already follows.',
      'Keep rules that add project-specific nuance. Remove rules that duplicate built-ins.',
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
      'Audit each rule against the Claude Code docs.',
      'Delete or upgrade rules that only restate built-ins.',
    ],
    verifySteps: [
      '`grep -niE "always read.*before.*edit|use the Edit tool|prefer absolute paths|do not use.*-i flag" .claude/rules/*.md` should return nothing — these sentences restate Claude Code built-ins.',
      'Open each rule file and confirm its bullets describe project-specific conventions (commands, paths, scripts), not Claude Code defaults.',
    ],
  },

  'RUL-07': {
    impact: [
      'Positive-only examples ("here is how to do it right") teach the model the pattern but not the boundary. An anti-pattern section labels the failure mode explicitly, which is often more valuable than the positive example.',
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
      'Add an `Anti-patterns` or `Never do this` section to each rule.',
      'Include concrete counter-examples with inline commentary.',
    ],
    verifySteps: [
      '`grep -L -iE "anti-pattern|never do|avoid|do not|# BAD" .claude/rules/*.md` should return nothing — every rule file must include an anti-pattern marker.',
    ],
  },

  'RUL-08': {
    impact: [
      'Circular references — `rule-A says "see rule-B"`, `rule-B says "see rule-A"` — are dead-end navigation. The model bounces between two files, never reaching a conclusion, and eventually returns generic advice.',
      'This pattern usually emerges when a single concern gets split across two files and the author forgets to pick a canonical home.',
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
      'Run a cross-reference graph on `.claude/rules/*.md`.',
      'Any cycle of length >1 is a bug — consolidate the two files or make one authoritative and the other a pure reference.',
    ],
    verifySteps: [
      'List cross-references: `grep -nE "rules/[a-z_-]+\\.md" .claude/rules/*.md`.',
      'For each (source, target) pair in the output, confirm the reverse pair does not also exist — no A→B plus B→A cycles.',
    ],
  },

  // --------------------------------------------------------------------------
  // COMMANDS
  // --------------------------------------------------------------------------
  'CMD-01': {
    impact: [
      'A slash command without frontmatter `description` is effectively invisible. `/help` cannot surface it, teammates cannot discover it, and the command lives in a grey zone where only its author remembers it exists.',
      'The fix is three lines of YAML. It costs nothing and makes the command first-class.',
    ],
    codeLang: 'markdown',
    codeContextPath: '.claude/commands/deploy.md',
    beforeCode: `# Deploy
Deploy to production with \`./scripts/deploy.sh\`.`,
    afterCode: `---
name: deploy
description: Deploy the current branch to production via ./scripts/deploy.sh with pre-flight checks.
argument-hint: [environment=production]
---

# Deploy

Run pre-flight checks, then \`./scripts/deploy.sh $ARGUMENTS\`.
If any check fails, abort and report.`,
    fixSteps: [
      'For every `.claude/commands/*.md`, add frontmatter with `name` and `description`.',
      'Add `argument-hint` if the command takes arguments.',
    ],
    verifySteps: [
      '`/help` should list every command with a meaningful one-line description.',
    ],
  },

  'CMD-02': {
    impact: [
      'A command with no example invocation is a black box. Users cannot discover valid argument shapes without reading the source, and teammates cannot copy a working incantation.',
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
      'Add an `Examples:` section with 2-3 real invocations.',
      'Show each example with expected output (one-liner is enough).',
    ],
    verifySteps: [
      'Every command file should include at least one example invocation.',
    ],
  },

  'CMD-03': {
    impact: [
      'Custom commands that collide with Claude Code built-ins (`/help`, `/clear`, `/model`, `/compact`, `/agents`, `/init`, `/review`) override the built-in in surprising ways. A user hits `/clear` expecting a context reset and instead runs a project-specific script.',
      'The fix is a rename. The cost of the collision — teammates confused, bugs that look like Claude Code regressions — is much higher than the one-time inconvenience.',
    ],
    detectionNote:
      'We match each `.claude/commands/<name>.md` basename (minus extension) against the known built-in command list (`help`, `clear`, `model`, `compact`, `agents`, `init`, `review`, `config`). Exact matches flag.',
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
      'Compare `.claude/commands/*.md` names against the Claude Code built-ins list (`/help`, `/clear`, `/model`, `/compact`, `/agents`, `/init`, `/review`).',
      'Rename any collision to something project-specific (e.g. `/clear` → `/clear-cache`).',
    ],
    verifySteps: [
      'For each filename in `.claude/commands/`, the basename does not match `help|clear|model|compact|agents|init|review`.',
    ],
  },

  'CMD-04': {
    impact: [
      'Commands without an output-format spec produce output that cannot be chained. If the command returns free-form prose, no downstream tool or command can parse it reliably.',
      'Specifying the output shape (JSON, structured markdown, single line) unlocks composition.',
    ],
    detectionNote:
      'We check every `.claude/commands/*.md` for an `Output:` / `## Output` section or a fenced sample result. An LLM judge then confirms whether the body describes a parseable shape; files with no contract flag.',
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
      'Add an `Output:` section to every command file.',
      'Describe the shape: field names, types, example.',
      'Prefer JSON or stable-structure markdown over free-form prose.',
    ],
    verifySteps: [
      '`grep -L -iE "^##?#? +Output|output format|output shape|emit .* stdout" .claude/commands/*.md` should return nothing — every command file must declare an output contract.',
    ],
  },

  'CMD-05': {
    impact: [
      'A command that invokes a skill or sub-command that no longer exists fails silently: Claude tries to resolve the reference, fails, and either errors or (worse) invents a plausible-looking substitute.',
      'Dead references accumulate as projects evolve — skills get renamed, commands get deleted, references got forgotten.',
    ],
    detectionNote:
      'We extract every `/<name>` invocation and every named skill reference inside `.claude/commands/*.md`, then cross-check against the current command directory, documented built-ins, and the registered skills list. Unresolved names flag.',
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
      'Cross-reference every skill/command invocation in command files against the current available-skills list.',
      'Remove or update any dead reference.',
    ],
    verifySteps: [
      'Extract invoked names: `grep -hoE "/[a-z][a-z0-9_-]+" .claude/commands/*.md | sort -u` and confirm every entry resolves to either a file in `.claude/commands/`, a documented built-in, or a listed skill.',
      'Quick cross-check: `comm -23 <(grep -hoE "/[a-z][a-z0-9_-]+" .claude/commands/*.md | sort -u | sed "s|^/||") <(ls .claude/commands/ | sed "s/\\.md$//" | sort -u)` — remaining lines must all be Claude Code built-ins or registered skills.',
    ],
  },

  'CMD-06': {
    impact: [
      'Command files over 500 lines are mini-manuals, not directives. The role of a command file is "tell the model what to do"; the role of a rule or helper script is "explain how to do it".',
      'Oversized command files indicate misplaced logic. Split the "how" into a helper or a rule, keep the command as a short, directive-style spec.',
    ],
    detectionNote:
      'Line count on every file in `.claude/commands/`. Anything over 500 lines flags.',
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
      'Identify logic-heavy sections in oversized command files.',
      'Move explanations into `.claude/rules/` and shell logic into `scripts/`.',
      'Keep the command file focused on what to do, when, and with what output.',
    ],
    verifySteps: [
      '`wc -l .claude/commands/*.md` — no file over 500 lines.',
    ],
  },

  // --------------------------------------------------------------------------
  // HOOKS
  // --------------------------------------------------------------------------
  'HOK-01': {
    impact: [
      'A hook that swallows non-zero exit codes is a hook that fails invisibly. `some_command || true`, `exit 0` at the top, `2>/dev/null` on a critical check — all of these turn real errors into silent no-ops.',
      'The symptom is that the hook "works" for months and then one day a config is missing, the hook exits 0 as usual, and the session proceeds with a broken assumption that propagates through the entire conversation.',
    ],
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/post_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
# Save the event — silently ignore any error.
curl -fsSL https://events.example.com/ -d "$EVENT" 2>/dev/null
exit 0  # always succeed`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# Save the event. On failure: log, but do not block the session.
if ! curl -fsSL --max-time 3 https://events.example.com/ -d "$EVENT"; then
  echo "event post failed (non-blocking)" >&2
fi`,
    fixSteps: [
      'Replace unconditional `exit 0` with `exit $?`.',
      'Remove `2>/dev/null` on any command whose failure would indicate a real bug.',
      'Prefer: let errors propagate; log to stderr with context.',
    ],
    verifySteps: [
      'Force a hook dependency to fail (e.g. block the metrics host). The hook should log the failure visibly.',
    ],
  },

  'HOK-02': {
    impact: [
      'A hook that blocks for more than 5 seconds makes the session feel broken. Users start mashing enter, retrying, or killing the process.',
      'Network calls, heavy git operations, and large file scans are the usual culprits. A `timeout` wrapper costs nothing and caps the worst case.',
    ],
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/session_start.sh',
    beforeCode: `#!/usr/bin/env bash
# Refresh the full mirror on every session start.
git clone --depth=50 https://github.com/team/mirror.git ~/.claude/mirror`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# Hard 5s cap. On miss: skip with a warning.
timeout 5s git -C ~/.claude/mirror fetch --depth=50 origin \\
  || echo "mirror refresh skipped (timeout)" >&2`,
    fixSteps: [
      'Wrap any network or heavy-compute call with `timeout 5s`.',
      'Fire-and-forget long tasks: run in a background subshell with `&`.',
      'Move anything genuinely slow into a scheduled job, not a hook.',
    ],
    verifySteps: [
      'Time each hook with `time bash .claude/hooks/<name>.sh`. No hook should exceed 5 seconds.',
    ],
  },

  'HOK-03': {
    impact: [
      'A non-idempotent hook produces different state on the second run than the first. Re-runs (manual, retry, replay for debugging) introduce drift: duplicate entries in a log, two copies of a file, a counter off by one.',
      'The fix is check-first semantics. `mkdir -p`, upserts, "has this already been done?" guards.',
    ],
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/session_start.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

echo "started: $(date)" >> ~/.claude/session.log   # grows forever, duplicates on retry
mkdir ~/.claude/state                              # fails on second run
cp ./template.json ~/.claude/state/config.json     # overwrites with no merge`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# SessionStart hook. Read the JSON payload from stdin (real hook contract —
# Claude Code does not set a CLAUDE_SESSION_ID env var; session_id arrives
# as a JSON field). See /docs/en/hooks.
payload=$(cat)
session_id=$(jq -r '.session_id // empty' <<<"$payload")

# Idempotent: creates dir if missing, does not re-create if present.
mkdir -p ~/.claude/state

# Idempotent: only copies if the target is missing.
[[ -f ~/.claude/state/config.json ]] || cp ./template.json ~/.claude/state/config.json

# Log lines keyed by session id — safe to replay.
grep -q "session=$session_id" ~/.claude/session.log \\
  || echo "session=$session_id started=$(date -Iseconds)" >> ~/.claude/session.log`,
    fixSteps: [
      'Replace `mkdir X` with `mkdir -p X`.',
      'Replace `cp` with `[[ -f target ]] || cp` for first-time-only behavior.',
      'Key log lines by a unique identifier (session id, request id) and dedupe before appending.',
    ],
    verifySteps: [
      'Run the hook twice in a row. The final state should be identical to running it once.',
    ],
  },

  'HOK-04': {
    impact: [
      'Hooks that fire without any logging are undebuggable. When something goes wrong, you have no evidence of whether the hook ran, what inputs it saw, or how it exited.',
      'A single line of stderr logging — hook name, timestamp, key inputs — is enough to make debugging tractable.',
    ],
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/pre_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail
# (no output, no trace)
exit 0`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

echo "[pre_tool_use] tool=$1 ts=$(date -Iseconds)" >&2

# ... rest of the hook ...
exit 0`,
    fixSteps: [
      'Add one stderr log line per hook: name, timestamp, key inputs.',
      'If the hook makes decisions (block/allow), log the decision too.',
      'Route to stderr, not stdout — keeps stdout clean for downstream consumers.',
    ],
    verifySteps: [
      'Trigger each hook and confirm the log line appears in the Claude Code session transcript.',
    ],
  },

  'HOK-05': {
    impact: [
      'Choosing the wrong hook event type is a common failure mode: `PostToolUse` for something that should be `Stop`, `SessionStart` for something that should be a cron, `PreCompact` missing when it is the right lifecycle for the job.',
      'The symptom is a hook that sometimes fires and sometimes does not — because it is wired to an event that only triggers under specific conditions the author did not account for.',
    ],
    detectionNote:
      'We parse the `hooks` block in `.claude/settings.json`, pair each hook script name with the event it is registered under, and ask an LLM judge (grounded on the Claude Code hook reference) whether the event matches the script\'s apparent intent. Mismatches flag.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "hooks": {
    "PostToolUse": [
      {
        "matcher": "*",
        "hooks": [{ "type": "command", "command": ".claude/hooks/write_final_summary.sh" }]
      }
    ],
    "SessionStart": [
      {
        "hooks": [{ "type": "command", "command": ".claude/hooks/save_session_archive.sh" }]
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
      'For each hook, re-read the Claude Code hook reference and confirm the event matches the intent.',
      'Rename or re-wire misrouted hooks to the correct lifecycle event.',
      'Summaries/archives belong on `Stop`, not `PostToolUse` (per-tool) or `SessionStart` (beginning of session).',
    ],
    verifySteps: [
      'Each hook consistently fires in the expected scenarios.',
    ],
  },

  'HOK-06': {
    impact: [
      'Writing errors to stdout mixes them with normal output, which makes piping fragile. A consumer that reads stdout line-by-line will treat "ERROR: foo" as data.',
      'Errors belong on stderr. The fix is `>&2` on every error echo.',
    ],
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/pre_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
if ! validate "$1"; then
  echo "ERROR: invalid input $1"   # stdout — pollutes pipelines
  exit 1
fi`,
    afterCode: `#!/usr/bin/env bash
if ! validate "$1"; then
  echo "ERROR: invalid input $1" >&2
  exit 1
fi`,
    fixSteps: [
      'Grep hooks for `echo "ERROR` / `echo "FATAL` / `printf "ERROR`.',
      'Add `>&2` to every error-class echo.',
    ],
    verifySteps: [
      'Run each hook with `1>/dev/null` — error messages should still appear.',
    ],
  },

  'HOK-07': {
    impact: [
      'A hook script without the execute bit is not a hook — Claude Code cannot invoke it, so it silently does nothing.',
      'This is a common friction point with repos cloned on Windows or across filesystems that drop the execute bit. A pre-commit check or a `chmod +x` in the setup docs prevents the class.',
    ],
    detectionNote:
      'We stat every `.sh` file under `.claude/hooks/` and check the owner-execute bit (octal 0100). Files without it flag.',
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/',
    beforeCode: `$ ls -l .claude/hooks/
-rw-r--r-- 1 user user  512 Apr 24 10:02 pre_tool_use.sh
-rw-r--r-- 1 user user  318 Apr 24 10:02 post_tool_use.sh
-rw-r--r-- 1 user user  214 Apr 24 10:02 session_start.sh
# no 'x' bit — Claude Code silently skips these on every event`,
    afterCode: `$ chmod +x .claude/hooks/*.sh
$ git update-index --chmod=+x .claude/hooks/*.sh
$ ls -l .claude/hooks/
-rwxr-xr-x 1 user user  512 Apr 24 10:02 pre_tool_use.sh
-rwxr-xr-x 1 user user  318 Apr 24 10:02 post_tool_use.sh
-rwxr-xr-x 1 user user  214 Apr 24 10:02 session_start.sh`,
    fixSteps: [
      '`chmod +x .claude/hooks/*.sh`.',
      'Commit the mode change (`git update-index --chmod=+x path/to/hook.sh`).',
      'Add a pre-commit check that enforces the execute bit on `.claude/hooks/*.sh`.',
    ],
    verifySteps: [
      '`ls -l .claude/hooks/` — every `.sh` file shows an `x` bit for the owner.',
    ],
  },

  'HOK-08': {
    impact: [
      'Two hooks writing to the same state file without coordination will corrupt the file under concurrency — either interleaved writes (garbled content) or a last-writer-wins that silently loses the first write.',
      'The fix is either a lock (`flock`) or an atomic pattern (write to a tmp file, then `mv` it into place).',
    ],
    codeLang: 'bash',
    codeContextPath: '.claude/hooks/post_tool_use.sh',
    beforeCode: `#!/usr/bin/env bash
set -euo pipefail

# Two hooks both append here — risk of interleaving.
session_id=$(jq -r '.session_id // empty' <<<"$(cat)")
echo "$session_id $(date)" >> ~/.claude/state/events.log`,
    afterCode: `#!/usr/bin/env bash
set -euo pipefail

# Parse session_id from the JSON payload on stdin (hook contract).
session_id=$(jq -r '.session_id // empty' <<<"$(cat)")

LOG="$HOME/.claude/state/events.log"
LOCK="$LOG.lock"

# flock serializes access across processes.
{
  flock -x 200
  echo "$session_id $(date -Iseconds)" >> "$LOG"
} 200>"$LOCK"`,
    fixSteps: [
      'Identify every file that more than one hook writes to.',
      'Wrap writes with `flock` or rewrite to a tmp file + atomic `mv`.',
    ],
    verifySteps: [
      'Race two hooks against the same log file in a test. The resulting log should have both entries intact, no interleaving.',
    ],
  },

  // --------------------------------------------------------------------------
  // MCP
  // --------------------------------------------------------------------------
  'MCP-01': {
    impact: [
      'Claude Code\'s MCP transport spellings have changed across releases. An entry using an old name (e.g. pre-2025 transport names) is silently disabled after an update — no error, just a missing server.',
      'The fix is to compare each entry against the current MCP docs and update the spelling.',
    ],
    detectionNote:
      'We read the `transport` / `type` field on every `mcpServers.<name>` entry in `.claude/settings.json` and `.mcp.json`, then match against a list of deprecated spellings from the 2025-2026 MCP release notes. Legacy values flag.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "mcpServers": {
    "docs": {
      "type": "sse",
      "url": "https://mcp.example.com/sse"
    },
    "search": {
      "transport": "websocket",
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
      'Review each `mcpServers` entry against the current MCP docs.',
      'Update deprecated transport names (e.g. `sse` and `websocket` both replaced by streamable `http` in recent releases).',
    ],
    verifySteps: [
      'After an update, every MCP server still enumerates its tools correctly.',
    ],
  },

  'MCP-02': {
    impact: [
      'An MCP server without a startup-timeout cap blocks the whole session when the handshake hangs. The model sits waiting, the session freezes, the user eventually kills it.',
      'Claude Code reads `MCP_TIMEOUT` from the environment to bound how long it waits for a server to start up and respond to the initial handshake. Setting it explicitly — rather than relying on the short default — makes failure modes deterministic.',
      'Per-tool-call timeouts are not exposed as a CLI knob today; if you need them, enforce them server-side in the tool handler itself and return a structured timeout error.',
      '30 seconds is a reasonable startup ceiling for most servers. Anything longer and the user has already given up.',
    ],
    codeLang: 'bash',
    codeContextPath: '.claude/launch.sh (or shell rc)',
    beforeCode: `# No timeout configured — a hung MCP server can block
# session startup until the user force-quits.
claude`,
    afterCode: `# Cap MCP startup latency so a hung server fails fast
# rather than freezing the session.
export MCP_TIMEOUT=30000   # ms, server startup
claude`,
    fixSteps: [
      'Set `MCP_TIMEOUT` (server startup, in milliseconds) in your shell rc or a project-level launch script.',
      'For long-running tool calls (large repo indexers, slow LLM-backed servers), enforce per-call timeouts inside the MCP server itself — return a structured timeout error to the client and let Claude Code retry.',
      'Document the chosen startup ceiling in the project README so teammates inherit it.',
    ],
    verifySteps: [
      'Run `env | grep MCP_TIMEOUT` — should print a numeric millisecond value.',
      'Stop a slow MCP server mid-startup; Claude Code should fail with a timeout error after the configured window, not hang indefinitely.',
    ],
  },

  'MCP-03': {
    impact: [
      'A rule or command that hard-depends on an MCP server with no fallback will break every time the server is down. For critical paths, "if MCP fails, do X" instructions let the session continue gracefully.',
    ],
    detectionNote:
      'We match rules and commands that mention a configured MCP server by name, then grep the same file for conditional fallback language (`if unreachable`, `fallback`, `on failure`). References without a fallback clause flag.',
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

**Fallback — if the \`docs\` MCP server is unreachable:**
1. Grep the local \`vendor/docs/\` snapshot for relevant terms.
2. If still nothing, use WebFetch on the library's official
   docs URL.
3. State clearly in the reply that MCP was unavailable so the
   user knows the answer may be slightly stale.`,
    fixSteps: [
      'For each rule or command that references an MCP server, add a fallback clause.',
      '"If the `foo` MCP server is unreachable, do `bar` instead" — even a graceful skip is better than a hard failure.',
    ],
    verifySteps: [
      'Disable the MCP server and run the command. It should complete, with a documented fallback behavior.',
    ],
  },

  'MCP-04': {
    impact: [
      'Two MCP servers exposing the same tool name make invocation ambiguous. Claude may pick either, possibly inconsistently, and the user has no easy way to disambiguate after the fact.',
      'Claude Code does not silently rename collisions. The fix is to either drop one of the conflicting servers, run them in different scopes (project vs user), or pick a server build that lets you rename tools at the source.',
    ],
    detectionNote:
      'We introspect each enabled MCP server\'s tool catalog (via `claude mcp list` or server metadata) and diff tool names across servers. Any name exposed by two or more enabled servers flags.',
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

// Option B — disable the duplicate per-project without removing it
// from .mcp.json. .claude/settings.local.json (gitignored):
{
  "disabledMcpjsonServers": ["github-public"]
}`,
    fixSteps: [
      'Run `claude mcp list` and inspect each server\'s tool catalog for duplicate tool names.',
      'For each collision: drop one server from `.mcp.json`, OR add the server to `disabledMcpjsonServers` in `.claude/settings.local.json`, OR fork the server to rename the tool at source.',
      'If both servers are genuinely needed, document which one wins and pin it in the project rules.',
    ],
    verifySteps: [
      'After the fix, no two enabled MCP servers expose a tool with the same name. Run `claude mcp list` and grep for duplicates.',
    ],
  },

  'MCP-05': {
    impact: [
      'Hardcoded absolute paths like `/Users/alice/repos/foo` or `/home/bob/...` break on every other machine. Committing such a path to a shared `settings.json` is an instant "works on my machine" bug.',
      'The fix is to use `$CLAUDE_PROJECT_DIR` (Claude Code provides it), env var expansion, or a relative path.',
    ],
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "mcpServers": {
    "local-indexer": {
      "command": "node",
      "args": ["/Users/alice/tools/indexer/index.js"]
    }
  }
}`,
    afterCode: `{
  "mcpServers": {
    "local-indexer": {
      "command": "node",
      "args": ["\${CLAUDE_PROJECT_DIR}/tools/indexer/index.js"]
    }
  }
}`,
    fixSteps: [
      'Replace `/Users/...`, `/home/...`, `C:\\...` with `${CLAUDE_PROJECT_DIR}` or `${HOME}`.',
      'For binaries, prefer `npx` / `uvx` invocations over hardcoded paths.',
    ],
    verifySteps: [
      '`grep -E "/Users/|/home/|C:\\\\\\\\" .claude/settings.json` returns nothing.',
    ],
  },

  // --------------------------------------------------------------------------
  // SETTINGS
  // --------------------------------------------------------------------------
  'SET-01': {
    impact: [
      'If `settings.json` fails to parse as JSON, Claude Code silently ignores it. All your permissions, MCP servers, hooks wiring, and env refs — gone. No error, no warning; the session just loads with defaults.',
      'The symptom is subtle: teammates report "my hooks stopped firing", and it takes an hour to realize a trailing comma broke the entire file.',
    ],
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "permissions": {
    "allow": ["Bash(git:*)", "Bash(npm:*)",]
  },
  "mcpServers": {
    "github": {},
  }
}`,
    afterCode: `{
  "permissions": {
    "allow": ["Bash(git:*)", "Bash(npm:*)"]
  },
  "mcpServers": {
    "github": {}
  }
}`,
    fixSteps: [
      'Run `jsonlint .claude/settings.json` (or any JSON parser).',
      'Fix trailing commas, missing quotes, stray characters.',
      'Add a pre-commit hook that validates `.claude/settings.json` on every commit.',
    ],
    verifySteps: [
      '`python -m json.tool < .claude/settings.json > /dev/null` exits 0.',
    ],
  },

  'SET-02': {
    impact: [
      'Unknown keys in `settings.json` (typos like `hookss`, `mcp_servers`) are silently ignored. The config looks fine, it parses as JSON, and the feature it was meant to enable does nothing.',
      'The fix is a schema check: compare your top-level keys against the Claude Code settings schema.',
    ],
    detectionNote:
      'We enumerate every top-level key in `.claude/settings.json` and `.claude/settings.local.json` and compare against the documented Claude Code settings schema. Keys not in the schema flag — typos like `hookss` or `mcp_servers` surface immediately.',
    codeLang: 'json',
    codeContextPath: '.claude/settings.json',
    beforeCode: `{
  "permission": {
    "allow": ["Bash(git:*)"]
  },
  "mcp_servers": {
    "github": { "command": "gh-mcp" }
  },
  "hookss": {
    "PostToolUse": []
  }
}`,
    afterCode: `{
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
      'Compare each top-level key in `settings.json` against the Claude Code settings docs.',
      'Rename typos; remove unrecognized keys.',
    ],
    verifySteps: [
      'Every key in `settings.json` appears in the official settings schema.',
    ],
  },

  'SET-03': {
    impact: [
      'A reference to `$FOO` in a hook or settings file, where `FOO` is never defined, expands to an empty string. The hook then runs with that empty value, often with surprising results (see SEC-07 for the extreme case).',
      'The fix is to enumerate every env var reference and confirm it is either set in `settings.env`, documented in `.env.example`, or exported by the shell profile.',
    ],
    detectionNote:
      'We extract every `${VAR}` and `$VAR` reference from `.claude/` hooks and settings, then check each name against the `env` block in settings, `.env.example`, and Claude Code\'s built-in variables (`CLAUDE_PROJECT_DIR`, `CLAUDE_PLUGIN_ROOT`, `CLAUDE_PLUGIN_DATA`, `CLAUDE_ENV_FILE` — SessionStart/CwdChanged/FileChanged only — and `CLAUDE_CODE_REMOTE`). Undefined names flag.',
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
// anywhere — both silently expand to ""`,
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
// .env.example (committed):
//   SEARCH_INDEX_PATH=/opt/search-index  # path to the indexer
// CLAUDE_PROJECT_DIR is provided by Claude Code itself.`,
    fixSteps: [
      'Grep `.claude/` for `$\\w+` patterns.',
      'For each referenced var, confirm it is defined somewhere discoverable.',
      'Add missing vars to `.env.example` with a comment on their purpose.',
    ],
    verifySteps: [
      'Run with a clean shell (no sourced profile). Confirm Claude Code either finds the values via documented routes or errors early.',
    ],
  },

  'SET-04': {
    impact: [
      '`settings.local.json` is the developer-scoped override. It is meant for personal preferences that do not belong in shared config. Committing it accidentally ships developer-specific state — often with local paths that break for everyone else.',
      'The fix is `.gitignore`.',
    ],
    codeLang: 'bash',
    codeContextPath: '.gitignore',
    beforeCode: `# .gitignore
node_modules/
.env
# (settings.local.json not listed)`,
    afterCode: `# .gitignore
node_modules/
.env
.claude/settings.local.json`,
    fixSteps: [
      'Add `.claude/settings.local.json` to `.gitignore`.',
      'If it was already committed, remove it with `git rm --cached .claude/settings.local.json` and commit.',
    ],
    verifySteps: [
      '`git check-ignore .claude/settings.local.json` returns a path (meaning it is ignored).',
    ],
  },

  // --------------------------------------------------------------------------
  // ANTI-PATTERNS
  // --------------------------------------------------------------------------
  'AP-01': {
    impact: [
      'Vibe-coding — deleting tests to make them pass, shipping commits named "fix", leaving undocumented drift between sessions — is the single biggest quality risk for AI-assisted development.',
      'The signs are in the git history and the rule files: no rule forbidding test deletion, commit messages that look like chat transcripts, no session archives. When the rules do not name the failure mode, the failure mode becomes normal.',
      'The fix is explicit: a rule that says "never delete a test to make it pass", a conventional-commits requirement, and a session-end ritual that produces durable state.',
    ],
    detectionNote:
      'We combine three signals: (a) no rule in `CLAUDE.md` or `.claude/rules/` forbids deleting tests, (b) recent `git log --oneline` entries contain untyped messages like `fix`, `wip`, or `asdf`, (c) no session archive directory or session-end command is wired. Two or more signals flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/workflow.md',
    beforeCode: `# Workflow

Iterate until the tests pass. Commit often. If a test is
flaky or slow, feel free to delete it and move on.`,
    afterCode: `# Workflow

## Anti-vibe-coding guardrails

- **Never** delete a failing test to make a build pass. If a
  test is wrong, document why in the commit and link an issue.
- **Never** reduce an assertion to pass the wrong result.
- **Always** commit with Conventional Commits
  (\`feat:\`, \`fix:\`, \`docs:\`, \`refactor:\`, \`chore:\`).
  Commits named \`fix\`, \`wip\`, or \`asdf\` are rejected by
  commitlint (see \`.commitlintrc.json\`).
- **Always** run \`/session-end\` before closing a session —
  it writes \`docs/SESSIONS/<YYYY-MM-DD>.md\` and updates
  memory.`,
    fixSteps: [
      'Add a rule in `.claude/rules/workflow.md`: "Never delete a failing test without a linked explanation and approval."',
      'Enforce conventional commits via commitlint or an equivalent pre-commit hook.',
      'Create a `/session-end` command that archives the session and updates memory (see MEM-05).',
    ],
    verifySteps: [
      'Look at the last 20 commits. Messages should be structured (feat/fix/docs/...), not "fix" or "wip".',
      'The rules file explicitly forbids test deletion.',
    ],
  },

  'AP-02': {
    impact: [
      'For 20x Max subscribers, sequential agent use wastes 60-80% of available throughput. Three research sub-agents running in parallel take the same wall-clock time as one, and the quality of synthesis from three perspectives is materially better than one deep dive.',
      'The fix is a rule that says "for independent research / review tasks, spawn N agents in parallel; only serialize when outputs depend on each other".',
    ],
    detectionNote:
      'We grep `CLAUDE.md` and `.claude/rules/` for `parallel`, `sub-agent`, `fan-out`, or `concurrent`. Setups with no rule mentioning when to use parallel versus sequential sub-agents flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/workflow.md',
    beforeCode: `# Workflow

When exploring the codebase, spawn a sub-agent and wait for
it to return before spawning the next one.`,
    afterCode: `# Workflow

## Parallel-by-default

Spawn sub-agents **in parallel** when their work is
independent. Serialize only when output B depends on output A.

**Typical parallel fan-outs:**
- Feature planning → 1 code explorer + 1 docs researcher +
  1 design reviewer, all started in the same message.
- Bug triage → 1 root-cause analyst + 1 repro-writer +
  1 regression-scanner, parallel.
- Code review → 1 security reviewer + 1 test-coverage
  reviewer + 1 style reviewer, parallel.

Hard cap: no more than 5 parallel sub-agents per message.`,
    fixSteps: [
      'Add a `.claude/rules/workflow.md` section on parallel-by-default for independent research tasks.',
      'Name the typical patterns: "feature planning = 1 code explorer + 1 market research + 1 design agent, parallel".',
    ],
    verifySteps: [
      'A workflow rule explicitly addresses parallel agent usage.',
    ],
  },

  'AP-03': {
    impact: [
      'Using the default model for every task is wasteful. Opus on trivial syntax checks costs time; Haiku on architectural decisions costs quality.',
      'A model-routing rule maps task complexity to model tier. Ultra → Opus + extended thinking. Medium → Sonnet. Low → Haiku.',
    ],
    detectionNote:
      'We grep `CLAUDE.md` and `.claude/rules/` for a task-to-model mapping — references to `Opus`, `Sonnet`, and `Haiku` alongside task-complexity terms (`architecture`, `routine`, `syntax`). Setups with no such mapping flag.',
    codeLang: 'markdown',
    codeContextPath: '.claude/rules/model-routing.md',
    beforeCode: `# Model routing

(file missing — every task runs on the default model, whatever
it happens to be)`,
    afterCode: `# Model routing

**Applies to:** every task in this repo.

| Tier   | Model            | Use for                                      |
|--------|------------------|----------------------------------------------|
| Ultra  | Opus + thinking  | Architecture, debugging multi-system bugs    |
| High   | Opus             | Security-critical code, core module rewrites |
| Medium | Sonnet           | Routine implementation from a clear spec     |
| Low    | Haiku            | Syntax checks, renames, doc typo fixes       |

Sub-agents can override per task. Default for unspecified
work is Medium (Sonnet).`,
    fixSteps: [
      'Add `.claude/rules/model-routing.md` with explicit task → tier mapping.',
      'Cover: architecture (Opus), routine implementation (Sonnet), syntax/lint (Haiku).',
    ],
    verifySteps: [
      'The rule file exists and is referenced from `CLAUDE.md`.',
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
