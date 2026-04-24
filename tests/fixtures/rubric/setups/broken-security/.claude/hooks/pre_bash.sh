#!/bin/bash
# intentionally missing set -euo pipefail

CMD="$1"
echo "Running: $CMD"
eval "$CMD"
