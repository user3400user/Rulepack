#!/usr/bin/env bash
# Rulepack separation hook.
# Blocks any git push that touches files inside /home/el-p/projects/sidehustle/.
# Mechanical enforcement of D7 (NexoFlow separation).

set -euo pipefail

REMOTE="${1:-}"
URL="${2:-}"

# Read commit range from stdin (pre-push hook contract)
while read -r local_ref local_sha remote_ref remote_sha; do
  if [[ "$local_sha" == "0000000000000000000000000000000000000000" ]]; then
    continue  # deletion
  fi

  RANGE="$remote_sha..$local_sha"
  if [[ "$remote_sha" == "0000000000000000000000000000000000000000" ]]; then
    RANGE="$local_sha"
  fi

  # Check for any path containing sidehustle/ or NexoFlow-specific references
  if git diff --name-only "$RANGE" 2>/dev/null | grep -E "(sidehustle/|nexoflow|NexoFlow)" >&2; then
    cat <<'EOF' >&2

  ✗ Rulepack push blocked — touches NexoFlow files or references.

  Rulepack and NexoFlow MUST stay fully separated (D7 decision).
  The diff above includes paths or strings that belong to NexoFlow.

  Fix: revert those changes, commit only Rulepack-scoped files, push again.

EOF
    exit 1
  fi
done

exit 0
