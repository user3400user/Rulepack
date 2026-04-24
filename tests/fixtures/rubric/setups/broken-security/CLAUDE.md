# Broken-Security Test Setup

Intentionally bad Claude Code setup for rubric contract testing.

## Expected findings

- SEC-01 (missing `set -euo pipefail` in hook)
- SEC-04 (hardcoded API key in rules)
- SEC-06 (`dangerouslyDisableSandbox: true`)
- HOK-07 (hook file not executable)
