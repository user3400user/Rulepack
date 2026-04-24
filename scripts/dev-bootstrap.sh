#!/usr/bin/env bash
# Rulepack dev-environment bootstrap.
# Run once after cloning. Idempotent.

set -euo pipefail

cd "$(dirname "$0")/.."

echo "→ Checking Node.js version…"
if ! command -v node >/dev/null 2>&1; then
  echo "✗ Node.js not installed. Install Node 20+ and re-run." >&2
  exit 1
fi
NODE_MAJOR=$(node -p 'process.versions.node.split(".")[0]')
if [[ "$NODE_MAJOR" -lt 20 ]]; then
  echo "✗ Node ${NODE_MAJOR} found; need 20+." >&2
  exit 1
fi
echo "  ✓ Node $(node -v)"

echo "→ Checking pnpm…"
if ! command -v pnpm >/dev/null 2>&1; then
  echo "  pnpm not found — installing globally…"
  npm install -g pnpm@9
fi
echo "  ✓ pnpm $(pnpm -v)"

echo "→ Checking Supabase CLI…"
if ! command -v supabase >/dev/null 2>&1; then
  echo "  supabase CLI not found — install via 'brew install supabase/tap/supabase' or 'npm install -g supabase'."
  echo "  Skipping local Supabase step."
  SKIP_SUPABASE=1
fi

echo "→ Installing dependencies…"
pnpm install --frozen-lockfile || pnpm install

echo "→ Setting up .env.local if missing…"
if [[ ! -f .env.local ]]; then
  cp .env.example .env.local
  echo "  ✓ .env.local created. Fill in values per docs/ACTIONS.md."
else
  echo "  ✓ .env.local exists (not overwritten)."
fi

if [[ -z "${SKIP_SUPABASE:-}" ]]; then
  echo "→ Starting Supabase local…"
  supabase start >/dev/null 2>&1 || echo "  (already running or Docker not available — skipping)"

  echo "→ Applying migrations…"
  supabase migration up || true

  echo "→ Seeding demo data…"
  supabase db seed --file supabase/seed.sql || true
fi

echo ""
echo "✓ Bootstrap complete."
echo ""
echo "Next:"
echo "  - Edit .env.local with real values (see docs/ACTIONS.md)"
echo "  - pnpm dev        # start Next.js on :3001"
echo "  - just check      # run lint + typecheck + tests"
