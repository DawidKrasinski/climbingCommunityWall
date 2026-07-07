#!/usr/bin/env bash
# Local dev: start Supabase (if needed) and reset DB (migrations + seed).
set -euo pipefail

cd "$(dirname "$0")/.."

if ! command -v supabase >/dev/null 2>&1; then
  echo "Supabase CLI not found."
  echo "Install: https://supabase.com/docs/guides/cli/getting-started"
  echo "  npm install -g supabase"
  echo "  # or: npx supabase ..."
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Docker is not running. Start Docker, then retry."
  exit 1
fi

echo "→ supabase start (if not already running)..."
supabase start

echo "→ supabase db reset (migrations + seed.sql)..."
supabase db reset

echo ""
echo "Done. Copy API URL and anon key from above into .env.local:"
echo "  VITE_SUPABASE_URL=http://localhost:54321"
echo "  VITE_SUPABASE_ANON_KEY=<anon key from supabase start>"
echo ""
echo "Demo logins (password: password123): marek@example.com, anna@example.com, ..."
