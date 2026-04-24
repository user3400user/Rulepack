# Rulepack developer shortcuts. Install: `brew install just` or `cargo install just`.

default:
  @just --list

# Bring up the full local dev env (Supabase + Next.js)
dev:
  supabase start
  pnpm dev

# Apply migrations + seed data
db-reset:
  supabase db reset --linked=false

# Run all quality gates (the CI check)
check:
  pnpm format:check
  pnpm -r typecheck
  pnpm --filter @rulepack/web lint
  pnpm -r test

# Run tests in watch mode for a single package
test-watch PACKAGE:
  pnpm --filter @rulepack/{{PACKAGE}} test:watch

# Run the rubric contract tests (self-consistency only, no LLM calls)
rubric-test:
  pnpm --filter @rulepack/web test -- rubric-contract

# Run the rubric TPR measurement (real API, costs money — gate at W5)
rubric-tpr:
  RUN_LLM_TESTS=1 pnpm --filter @rulepack/content-pipeline test

# Format everything
fmt:
  pnpm format

# Count Rulepack LOC (without node_modules / generated files)
loc:
  @find apps packages supabase tests docs .claude -type f \
    \( -name "*.ts" -o -name "*.tsx" -o -name "*.sql" -o -name "*.yaml" -o -name "*.md" -o -name "*.json" \) \
    -not -path "*/node_modules/*" -not -path "*/.next/*" \
    | xargs wc -l | tail -1

# Separation check — verify no NexoFlow references in diff
separation-check:
  @! git diff --name-only HEAD | grep -E "(sidehustle/|NexoFlow|nexoflow)" || (echo "✗ NexoFlow reference detected" && exit 1)

# Pre-commit hygiene
pre-commit:
  just separation-check
  just check
