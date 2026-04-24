# rul-rule-examples-lint

A standalone linter for `.claude/rules/*.md` files that enforces two
markers of useful rules: at least one concrete example, and at least one
anti-pattern section. Not a hook — run from CI or manually.

Addresses:

- **RUL-02** — no concrete example. Rules that only explain themselves
  get interpreted freely and silently drift from their intent.
- **RUL-07** — no anti-pattern section. The anti-pattern is often the
  clearest form of the rule; omitting it loses the shape of the wrong
  answer.

## What this installs

```
.claude/scripts/lint_rule_examples.sh                 (the linter)
.claude/rules/example-well-exampled-rule.md           (reference rule; only if missing)
```

## Install

```bash
./install.sh /path/to/your/project
```

Re-runs overwrite the linter; the example rule is seeded only on first
install so you can customise it.

## What counts as a pass

**RUL-02** — any of:

- A fenced code block (``` ``` ``` or `~~~`) anywhere in the file.
- A section heading matching `## Example`, `## Examples`, `### Example`,
  or `### Examples` (case-insensitive).

**RUL-07** — any of:

- `## Anti-pattern`, `## Anti-patterns`, `### Anti-pattern`, `### Anti-patterns`
- `## Avoid`, `### Avoid`
- `## Don't`, `### Don't`
- `## Bad`, `### Bad`

All headings match case-insensitively.

## Usage

```bash
# Scan every rule in the repo:
./.claude/scripts/lint_rule_examples.sh

# Scan specific files:
./.claude/scripts/lint_rule_examples.sh .claude/rules/security.md
```

Exits 1 on any violation, 0 if clean. Wire into CI.

## Verify

Happy path — the shipped example rule passes both checks:

```bash
./.claude/scripts/lint_rule_examples.sh .claude/rules/example-well-exampled-rule.md
echo "exit=$?"   # expect 0
```

Sad path — a rule with no examples and no anti-pattern section:

```bash
cat > /tmp/sparse-rule.md <<'EOF'
# Sparse rule

Always do the right thing. Never the wrong thing. We trust your judgement.
EOF
mkdir -p /tmp/rule-lint-demo/.claude/rules
mv /tmp/sparse-rule.md /tmp/rule-lint-demo/.claude/rules/sparse.md
(cd /tmp/rule-lint-demo && ./.claude/scripts/lint_rule_examples.sh 2>&1) || true
# expect: 2 violations (RUL-02, RUL-07), exit 1
rm -rf /tmp/rule-lint-demo
```

(The inline version above won't work verbatim because the linter
currently looks for `.claude/rules/` under the *current* directory — run
from a project root, or pass files as arguments.)

## When NOT to use

- You have a single rule file (like a minimal `CLAUDE.md`) and no plans
  for more. Over-engineering for one file.
- You deliberately keep some rules abstract (e.g. a principles document
  that's more like a manifesto). Either exempt those files by not
  passing them in, or add a section with a sentinel anti-pattern to
  silence the lint.
- Your rules are pure prose for a specific tone reason (e.g. literary,
  deliberately un-prescriptive). The linter will flag every one of them.

## Notes

- The linter is line-oriented grep. It does NOT try to render the
  markdown; nested code-fence edge cases (e.g. a fenced block inside a
  blockquote) may give surprising matches. In practice, if any fenced
  block appears anywhere in the file, RUL-02 passes.
- RUL-07's list of accepted headings is intentionally short. If your
  team prefers `## Pitfalls` or `## Gotchas`, fork the script and add
  them. Keep the list small so the lint stays meaningful.
- There's no hook variant. RUL-02 and RUL-07 both look at the whole
  file, and a PostToolUse(Edit) hook would fire on every in-progress
  save — noisy. Lint at commit time or in CI.
