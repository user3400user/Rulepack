# Example rule — the target style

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
