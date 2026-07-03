# Climbing Wall Community App (ClimbConnect)

> **Project status — early development.** The app is under active construction:
> features are incomplete and known bugs remain. Day-to-day work (fixes,
> experiments, breaking changes) happens on the [`wip`](../../tree/wip) branch.
> `main` holds an organized initial snapshot of the codebase.

A global climbing platform focused on connecting climbers through reputation,
experience and community knowledge — not followers or likes.

This iteration implements the **core partner loop** end-to-end:

> Landing → auth → onboarding → **Feed** → **Create partner request**
> → **Join** → **Realtime messaging** → **Log climb + mutual confirmation**
> → **Review (gated)** → **Trust score** updates on the profile.

## Stack

- React 18 + Vite 6 + Tailwind 4 + Radix/shadcn UI
- [Supabase](https://supabase.com) (Postgres, Auth, RLS, Realtime)
- TanStack Query (server state), react-router, react-i18next (EN/PL), Zod

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in the two VITE_SUPABASE_* values
npm run dev
```

### Option A — Local Supabase (recommended, fully reproducible)

Requires Docker and the [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
npm run db:reset        # supabase start + db reset (migrations + seed)
```

Or manually:

```bash
supabase start          # boots Postgres, Auth, Studio, Realtime locally
supabase db reset       # applies migrations in supabase/migrations + seed.sql
```

`supabase start` prints an **API URL** and **anon key** — put them in `.env.local`:

```
VITE_SUPABASE_URL=http://localhost:54321
VITE_SUPABASE_ANON_KEY=<anon key from `supabase start`>
```

Seeded demo accounts (password `password123`): `marek@example.com`,
`anna@example.com`, `tomasz@example.com`, `klaudia@example.com`.

### Option B — Hosted Supabase project

1. Create a project at [app.supabase.com](https://app.supabase.com).
2. Apply schema + seed (pick one):
   - **From code** (recommended — no SQL Editor paste):
     ```bash
     # Add DATABASE_URL to .env.local (Dashboard → Settings → Database → URI, session/direct, port 5432)
     npm run db:setup    # migrations + seed + auth repair (DATABASE_URL)
     npm run db:fix-auth # repair demo logins if seed already ran (same as db:seed-auth)
     npm run db:status   # list applied migrations (terminal, not Dashboard UI)
     ```
     Supabase **Dashboard → Database → Migrations** only shows history from `supabase db push` (CLI).
     Our Node script applies SQL directly — check **Table Editor** (`profiles`, `partner_requests`, …)
     or `app_schema_migrations` instead.
   - **SQL Editor** — run the generated bundle:
     ```bash
     npm run db:bundle:seed
     ```
     Open `supabase/dist/full-setup-with-seed.sql`, paste into Dashboard → SQL → New query, Run.
     Use this on an **empty** project (or only migrations if DB already has tables).
   - **CLI** (after `supabase login` + `supabase link --project-ref <ref>`):
     ```bash
     npm run db:push       # migrations only
     ```
     Then run `seed.sql` (or the seed section from the bundle) in the SQL Editor.
3. In Auth → Providers → Email, turn off **Confirm email** for instant login after signup.
4. Copy the project URL + anon key (Settings → API) into `.env.local`.

**Optional — `psql` with connection string** (Dashboard → Settings → Database):

```bash
npm run db:bundle:seed
psql "$DATABASE_URL" -f supabase/dist/full-setup-with-seed.sql
```

Add `DATABASE_URL` to `.env.local` (see `.env.example`).

## Project structure

```
src/
  app/App.tsx            # providers + router shell
  lib/                   # supabase client + types, i18n, trust formula, query client
  components/
    ui/                  # shadcn components
    shared/              # Avatar, TrustScore, TypeBadge, Stars, EmptyState
    layout/              # AppShell, BottomNav, MissingConfig
  features/
    auth/                # landing, login/signup, onboarding, AuthProvider, guards
    feed/                # feed (partner-request priority + filters)
    partner-requests/    # card, create (draft + preview), detail, join
    messaging/           # conversation list, realtime chat
    climbs/              # log climb + mutual confirmation
    reviews/             # gated review creation
    profile/             # trust, reviews, certs, climbing history
    atlas/               # community climbing map
    notifications/       # alerts + pending climb confirmations
supabase/
  migrations/            # schema, functions/triggers, RLS
  seed.sql               # local demo data
```

## Trust Score

A documented, tunable weighted formula (mirrored in SQL and `src/lib/trust.ts`):

| Input | Weight | Saturates at |
|-------|-------:|-------------:|
| Reviews (quality × coverage) | 40 | avg rating, 10 reviews |
| Confirmed climbs | 25 | 20 |
| Contributions (routes + areas) | 20 | 15 |
| Certifications | 10 | 3 |
| Account age | 5 | 365 days |

Recomputed by Postgres triggers whenever reviews, climb confirmations, or
certifications change.

## Commands

```bash
npm run dev        # dev server
npm run build      # production build
npm run typecheck  # tsc --noEmit
npm test           # vitest

# Database
npm run db:setup         # hosted: migrations + seed via DATABASE_URL (Node script)
npm run db:migrate       # hosted: pending migrations only
npm run db:fix-auth      # repair demo @example.com logins on hosted
npm run db:seed-auth     # alias for db:fix-auth
npm run db:reset         # local: Docker + Supabase CLI — migrations + seed
npm run db:push          # hosted: push migrations to linked project (CLI)
npm run db:bundle        # generate supabase/dist/migrations-only.sql
npm run db:bundle:seed   # generate supabase/dist/full-setup-with-seed.sql
```
