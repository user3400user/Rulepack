#!/usr/bin/env bash
# Rulepack NexoFlow-Protection hook.
# Blocks commits to the Rulepack repo during NexoFlow-lock hours (Mon-Wed 06-18 CH-time).
# Enforces the "15h/week, Fri-Sun + Tue/Thu evenings" rule mechanically.

set -euo pipefail

# TZ-aware day/hour via date. Requires CH/Europe-Zurich.
export TZ="Europe/Zurich"

DOW=$(date +%u)   # 1=Mon … 7=Sun
HOUR=$(date +%H | sed 's/^0//')

# Mon(1), Tue(2), Wed(3) between 06 and 17 inclusive → lock
if [[ "$DOW" -ge 1 && "$DOW" -le 3 && "$HOUR" -ge 6 && "$HOUR" -le 17 ]]; then
  cat <<'EOF' >&2

  ✗ Rulepack commit blocked — NexoFlow-lock hours.

  Current window: Mon-Wed 06-18 CH-Zeit is reserved for NexoFlow work.
  Rulepack commits allowed: Fri-Sun all day + Tue/Thu evenings (18:00+).

  If you are certain this is legitimate (e.g. emergency fix, weekend commit
  that syncs past midnight), you can bypass with:

      git commit --no-verify -m "..."

  But reconsider first. Rulepack must not displace NexoFlow.

EOF
  exit 1
fi

exit 0
