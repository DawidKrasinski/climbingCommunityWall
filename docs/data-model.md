# Data model overview

## Core entities

```
profiles          ← auth.users (trigger handle_new_user)
partner_requests  → group_conversation_id → conversations
partner_request_participants → status pending|accepted|declined
conversations     → kind: direct | partner_application | partner_group
messages          → client_id (idempotency)
climb_sessions    ← was "climbs"
session_participants
activities        → sends within a session
posts, training_sessions, events
reviews           → gated by confirmed session
rocks, routes, route_versions, areas
credentials       ← was "certifications"
notifications
```

## Important RPC functions

| Function | Purpose |
|----------|---------|
| `join_partner_request` | Joiner applies; creates application chat |
| `respond_partner_join` | Author accept/decline after joiner message |
| `ensure_partner_request_group` | Ensures group conversation exists |
| `get_or_create_direct_conversation` | 1:1 DM |
| `recompute_trust_score` | Updates `profiles.trust_score` from reviews |
| `handle_new_user` | Creates profile on signup |

See `supabase/migrations/` — especially `0002_functions.sql`, `0017_partner_groups.sql`, `0018_partner_application_flow.sql`, `0013_review_only_trust_score.sql`, `0005_domain_refactor.sql`.

## Renames (read old migrations carefully)

| Legacy | Current |
|--------|---------|
| `climbs` | `climb_sessions` |
| `climb_participants` | `session_participants` |
| `certifications` | `credentials` |

## RLS

Row Level Security policies in `supabase/migrations/0003_rls.sql` and follow-ups. Client-side rules in `src/lib/rules/**` mirror server checks for fast UX feedback — **server always wins**.

## Types

Generated/hand-maintained: `src/lib/supabase/database.types.ts`  
Client: `src/lib/supabase/client.ts`

## Migrations workflow

```bash
npm run db:reset      # local Docker + seed
npm run db:setup      # hosted via DATABASE_URL
npm run db:bundle:seed # SQL file for Dashboard
```

See root README for details.
