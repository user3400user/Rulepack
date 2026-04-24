#!/usr/bin/env bash
# Release a kit: build tarball, upload to Supabase, update `kits` row.
# Requires: SUPABASE_PROJECT_REF, SUPABASE_ACCESS_TOKEN, BRAND_ID env vars set.

set -euo pipefail

KIT_SLUG="${1:-}"
if [[ -z "$KIT_SLUG" ]]; then
  echo "Usage: $0 <kit-slug>" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
KIT_DIR="$ROOT/packages/kits/$KIT_SLUG"

if [[ ! -d "$KIT_DIR" ]]; then
  echo "✗ Kit not found: $KIT_DIR" >&2
  exit 1
fi

VERSION=$(grep -oE '\[[0-9]+\.[0-9]+\.[0-9]+\]' "$KIT_DIR/CHANGELOG.md" | head -1 | tr -d '[]')
if [[ -z "$VERSION" ]]; then
  echo "✗ No version found in $KIT_DIR/CHANGELOG.md" >&2
  exit 1
fi

echo "→ Building $KIT_SLUG@$VERSION"

RELEASES="$ROOT/packages/kits/_releases/$KIT_SLUG/$VERSION"
mkdir -p "$RELEASES"

TARBALL="$RELEASES/kit.tar.gz"

tar \
  --exclude='.DS_Store' \
  --exclude='*.log' \
  -czf "$TARBALL" \
  -C "$KIT_DIR" .

if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$TARBALL" | awk '{print $1}' > "$TARBALL.sha256"
else
  shasum -a 256 "$TARBALL" | awk '{print $1}' > "$TARBALL.sha256"
fi

CHECKSUM=$(cat "$TARBALL.sha256")
SIZE=$(wc -c < "$TARBALL")

echo "  ✓ Tarball: $TARBALL ($SIZE bytes)"
echo "  ✓ Checksum: $CHECKSUM"

echo ""
echo "→ Next steps (manual for now):"
echo "   1. Upload $TARBALL to Supabase Storage bucket 'kit-releases' at path 'kits/$KIT_SLUG/$VERSION/kit.tar.gz'"
echo "   2. Upload $TARBALL.sha256 to the same folder as 'kit.tar.gz.sha256'"
echo "   3. Update kits row: update kits set version = '$VERSION' where slug = '$KIT_SLUG';"
echo ""
echo "Automate this once you have supabase-js CLI or Storage-Write API access from this shell."
