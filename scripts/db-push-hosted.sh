#!/usr/bin/env bash
# Push migrations to a linked hosted Supabase project (no seed on remote by default).
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v supabase >/dev/null 2>&1; then
  echo "Supabase CLI not found. Install it or use: npm run db:bundle -- --seed"
  exit 1
fi

if [[ ! -f supabase/.temp/project-ref ]] && [[ ! -f .supabase/project-ref ]]; then
  echo "Project not linked. Run once:"
  echo "  supabase login"
  echo "  supabase link --project-ref <your-project-ref>"
  echo ""
  echo "Your project ref is in the dashboard URL: https://supabase.com/dashboard/project/<ref>"
  exit 1
fi

echo "→ Pushing migrations to linked remote project..."
supabase db push

echo ""
echo "Migrations applied. To add demo data on hosted DB, run in SQL Editor:"
echo "  supabase/dist/full-setup-with-seed.sql  (only seed section — or full file on empty DB)"
echo "Or: npm run db:bundle -- --seed  and run the generated file in SQL Editor."
