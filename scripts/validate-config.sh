#!/usr/bin/env bash
# Validate every YAML in packages/config/ against its expected schema.
# Runs in CI before build as a cheap guardrail.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# Simple yaml validity check via python (portable on CI + dev)
PY=$(command -v python3 || command -v python)

if [[ -z "$PY" ]]; then
  echo "✗ Need python to validate YAML. Install python3 or skip this script." >&2
  exit 1
fi

FAILED=0
for f in packages/config/*.yaml; do
  if ! "$PY" -c "import yaml, sys; yaml.safe_load(open('$f'))" 2>/dev/null; then
    echo "✗ $f — invalid YAML" >&2
    FAILED=1
  else
    echo "✓ $f"
  fi
done

# Basic schema checks on rubric
if ! "$PY" -c "
import yaml, sys
r = yaml.safe_load(open('packages/config/rubric.yaml'))
categories = ['security', 'memory', 'rules', 'commands', 'hooks', 'mcp', 'settings', 'anti_patterns']
for cat in categories:
    if cat not in r:
        print(f'✗ rubric.yaml missing category: {cat}'); sys.exit(1)
    for check in r[cat]:
        for field in ['id', 'severity', 'title', 'description', 'detection', 'evidence', 'fix_summary']:
            if field not in check:
                print(f'✗ rubric.yaml check {check.get(\"id\", \"?\")} missing {field}'); sys.exit(1)
print('✓ rubric schema')
"; then
  FAILED=1
fi

# Basic schema checks on thresholds
if ! "$PY" -c "
import yaml, sys
t = yaml.safe_load(open('packages/config/thresholds.yaml'))
required = ['confidence', 'rate_limits', 'cost_caps', 'gates', 'meta_angle']
for k in required:
    if k not in t:
        print(f'✗ thresholds.yaml missing {k}'); sys.exit(1)
print('✓ thresholds schema')
"; then
  FAILED=1
fi

# Basic schema check on scheduling
if ! "$PY" -c "
import yaml, sys
s = yaml.safe_load(open('packages/config/scheduling.yaml'))
if 'platforms' not in s or 'youtube_shorts' not in s['platforms']:
    print('✗ scheduling.yaml missing platforms.youtube_shorts'); sys.exit(1)
print('✓ scheduling schema')
"; then
  FAILED=1
fi

exit $FAILED
