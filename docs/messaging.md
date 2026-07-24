# Messaging

## Goal

Realtime 1:1 and group chat with offline-safe sends, unread badges, and desktop popup windows.

## Sending messages

### Outbox (offline / retry)

`src/features/messaging/outbox.ts` — `MessageOutbox` class

- Each send gets a stable **`clientId`** (idempotency key)
- Queued in `localStorage` (`cwc.outbox.v1`) when offline or on failure
- Server dedupes via unique index on `client_id` — retries never duplicate
- Max **5** attempts before marking failed

### Realtime delivery

`src/features/messaging/messageRealtime.ts`

- One Supabase channel per user: `messages:{userId}`
- Listens for `INSERT` on `messages` table
- Fan-out to invalidate queries + insert listeners (chat thread UI)

## Conversation list

- Queries: `src/features/messaging/queries.ts` — `useConversations`, summaries
- Unread: `src/lib/messaging/unread.ts` + `unreadQueries.ts`
- Read cursor: last read timestamp per conversation; inbound from others after cursor = unread
- Search: `mergeUserSearchResults()` — existing chats first, then other profiles

## UI modes

| Viewport | Behaviour |
|----------|-----------|
| Mobile | Full-screen `/messages/:id` (`ChatRouteScreen`) |
| Desktop | Messages rail + floating `ChatPopups` (`ChatPopupContext`) |

## Message grouping (iMessage-style)

`src/lib/messaging/messageTimeGroups.ts`

- Same sender within **5 minutes** → grouped bubble (`first` / `middle` / `last`)
- Controls border radius, avatar visibility, timestamp display

## Deep links

- Path format: `/messages/{uuid}`
- Helpers: `src/lib/messaging/deepLink.ts`
- Used by notifications and partner flow navigation

## Partner-related chats

See [partner-requests.md](./partner-requests.md) for `partner_application` vs `partner_group`.

## Key files

| File | Role |
|------|------|
| `src/features/messaging/outbox.ts` | Offline queue |
| `src/features/messaging/messageRealtime.ts` | Realtime subscription |
| `src/features/messaging/ChatView.tsx` | Thread UI |
| `src/features/messaging/useChatThread.ts` | Thread hook + send |
| `src/lib/messaging/unread.ts` | Unread math |
| `src/features/messaging/outbox.test.ts` | Outbox tests |

## Tests

- `src/features/messaging/outbox.test.ts`
- `src/lib/messaging/unread.test.ts`
- `src/test/integration.spec.ts` (chat after join)
