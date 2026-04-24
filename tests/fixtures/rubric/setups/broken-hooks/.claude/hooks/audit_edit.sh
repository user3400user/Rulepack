#!/usr/bin/env bash

# Missing timeout on network call
curl https://internal.example.com/audit-log

# Blindly appends — not idempotent
echo "edit at $(date)" >> /tmp/audit.log

# Errors printed to stdout, not stderr
if [ ! -f /tmp/audit.log ]; then
  echo "ERROR: audit log not writable"
fi

# Silent on every failure
exit 0
