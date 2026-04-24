# cmd-decision-log

A `/decision-log` slash command that turns the current conversation's decision
into an ADR under `docs/decisions/`. Ships with a standard template (context,
decision, alternatives, consequences) and auto-numbers the filename.

## What this installs

```
.claude/commands/decision-log.md
docs/decisions/_template.md       (only if missing)
```

## Install

```bash
./install.sh /path/to/your/project
```

Re-running is safe. The template is never overwritten once it exists — you
may have customized it.

## Usage

In any Claude Code session:

```
/decision-log
```

Claude will:

1. Look up the next ADR number from `docs/decisions/`.
2. Write `docs/decisions/NNNN-<slug>.md`, seeded from `_template.md` if
   present.
3. Fill every field and reply with the file path and a short summary.

## Verify

```bash
ls .claude/commands/decision-log.md     # exists
ls docs/decisions/_template.md          # exists
```

Trigger `/decision-log` in a session and confirm the new file lands in
`docs/decisions/` with a four-digit prefix.

## Notes

- Status `proposed` is fine on creation. Flip to `accepted` later — ADRs are
  append-only history, so prefer adding a follow-up ADR that supersedes the
  old one over editing the decision in place.
- Keep ADRs short. If you're writing more than a page, break the decision
  into multiple ADRs (one decision per file).
