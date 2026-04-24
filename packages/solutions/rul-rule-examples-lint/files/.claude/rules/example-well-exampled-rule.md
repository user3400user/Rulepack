# Example rule — passes lint_rule_examples.sh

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
