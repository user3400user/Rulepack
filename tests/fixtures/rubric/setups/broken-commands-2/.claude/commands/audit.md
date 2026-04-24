---
name: audit
description: Run a security audit across the repo.
---

# /audit

Runs a full security audit.

## Steps

1. Invoke the `security-xray-deluxe` skill to scan all source files.
2. Collect the skill's findings.
3. Pipe the output into the `compliance-oracle-v3` skill for cross-referencing.
4. Report the combined result.

## Output

A markdown report with findings grouped by severity.

## Examples

    /audit
    /audit --scope=backend
