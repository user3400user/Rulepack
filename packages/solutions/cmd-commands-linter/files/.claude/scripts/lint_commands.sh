#!/usr/bin/env bash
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
