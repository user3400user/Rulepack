#!/usr/bin/env bash
set -euo pipefail

# Read hook payload from stdin (Claude Code hook contract)
payload=$(cat)

# Pull a cache directory path from the payload. No validation.
TARGET=$(echo "$payload" | jq -r '.cache_dir // "/tmp/cache"')

# Unguarded destructive deletion with a variable path —
# nothing checks that $TARGET starts with an expected absolute prefix.
rm -rf $TARGET

echo "cleaned $TARGET" >&2
