# ClimbConnect — documentation index

Detailed workflow docs live here. **Inline JSDoc** (`/** … */`) in source explains individual functions; these files explain cross-module flows.

## Product

| Doc | What it covers |
|-----|----------------|
| [core-loop.md](./core-loop.md) | End-to-end user journey: auth → feed → partner → chat → session → review → trust |
| [partner-requests.md](./partner-requests.md) | Partner cards, join, application chat, accept/decline, group chat |
| [sessions-and-reviews.md](./sessions-and-reviews.md) | Climb sessions, mutual confirm, review gating, trust score |
| [messaging.md](./messaging.md) | Realtime chat, outbox, unread, popups, conversation kinds |
| [feed.md](./feed.md) | Partners / community / friends tabs, social feed merge, engagement |
| [notifications.md](./notifications.md) | Types, grouping, deep links, toasts vs notification screen |
| [media.md](./media.md) | Upload limits, storage paths, entity kinds |
| [data-model.md](./data-model.md) | Main tables, renames, RPC functions, RLS overview |

## Code conventions

- Pure business rules: `src/lib/rules/**` — mirrored in Postgres where noted in JSDoc
- Server state: `src/features/*/queries.ts` (TanStack Query)
- Cross-system tests: `src/test/*.spec.ts`
- Contributor rules: `.cursor/rules/workflow.mdc`, `.cursor/rules/documentation.mdc`

## Setup

See root [README.md](../README.md) for local Supabase, env vars, and npm scripts.
