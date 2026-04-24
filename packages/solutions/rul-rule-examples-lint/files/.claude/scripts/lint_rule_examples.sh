#!/usr/bin/env bash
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
