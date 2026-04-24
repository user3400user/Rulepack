# Rubric Contract Test Fixtures

Deterministic test fixtures for the review-engine rubric. Used by `tests/integration/rubric.test.ts`
to measure True-Positive-Rate (TPR) against the current rubric version.

## Fixture layout

```
setups/
  <name>/
    CLAUDE.md               # optional top-level context
    .claude/...             # the actual setup under test
    memory/...              # optional memory files
    expected.json           # what the rubric SHOULD find
```

## Expected-JSON schema

```json
{
  "description": "string",
  "expected_findings": [
    {
      "check_id": "SEC-01",
      "severity": "critical",
      "must_appear": true,
      "evidence_file": ".claude/hooks/pre_bash.sh"
    }
  ],
  "expected_score_range": [low, high],
  "min_findings_total": number,
  "max_findings_total": number
}
```

## Scoring

TPR = (found_must_appear / total_must_appear). Target ≥ 0.70 to pass G-Acc at W5.

## Phase 1 fixtures (4 synthetic, 3 more before W5)

- `broken-security/` — SEC-01, SEC-02, SEC-04, SEC-06, HOK-01
- `broken-memory/` — MEM-01, MEM-06
- `broken-commands/` — CMD-01, CMD-02, CMD-03
- `broken-mcp/` — MCP-02, MCP-05, SEC-05

## To be added before G-Acc gate (W5)

- `broken-hooks/` — HOK-02, HOK-03, HOK-05, HOK-07
- `broken-settings/` — SET-01, SET-02, SET-03, SET-04
- `broken-anti-patterns/` — AP-01, AP-02, AP-03
- `public-reference-setup-1/` — a real open-source Claude Code setup cached as a tarball
- `public-reference-setup-2/` — another real one from a different domain
- `public-reference-setup-3/` — a third for variance

## What this is NOT

Not for marketing. Not shared publicly. Not a reviewable product. Purely internal test fixtures.
