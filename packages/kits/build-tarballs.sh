#!/usr/bin/env bash
# Rulepack kit release script.
# For each kit in packages/kits/*, build a tarball + SHA256, ready to upload to Supabase
# Storage (bucket: kit-releases, path: kits/<slug>/<version>/kit.tar.gz).

set -euo pipefail

cd "$(dirname "$0")"

OUT=${OUT:-./_releases}
mkdir -p "$OUT"

for kit_dir in */; do
  kit=${kit_dir%/}
  # Skip the build script itself and anything without a CHANGELOG
  if [[ "$kit" == "_releases" || ! -f "$kit/CHANGELOG.md" ]]; then
    continue
  fi

  # Pull the latest version from CHANGELOG.md
  version=$(grep -oE '\[[0-9]+\.[0-9]+\.[0-9]+\]' "$kit/CHANGELOG.md" | head -1 | tr -d '[]')
  if [[ -z "$version" ]]; then
    echo "✗ $kit — no version in CHANGELOG.md"
    continue
  fi

  out_dir="$OUT/$kit/$version"
  mkdir -p "$out_dir"
  tarball="$out_dir/kit.tar.gz"

  # Make the tarball. Exclude the release directory itself to avoid recursion.
  tar \
    --exclude='.DS_Store' \
    --exclude='*.log' \
    --exclude='.git*' \
    --exclude='_releases' \
    -czf "$tarball" \
    -C "$kit" .

  # Generate checksum (portable across macOS + Linux)
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$tarball" | awk '{print $1}' > "$tarball.sha256"
  else
    shasum -a 256 "$tarball" | awk '{print $1}' > "$tarball.sha256"
  fi

  echo "✓ $kit@$version → $tarball ($(wc -c < "$tarball") bytes)"
done

echo ""
echo "Next: upload $OUT/<kit>/<version>/kit.tar.gz and kit.tar.gz.sha256 to Supabase Storage"
echo "bucket 'kit-releases', path 'kits/<kit-slug>/<version>/'."
