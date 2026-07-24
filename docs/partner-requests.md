# Partner requests

## Goal

Let climbers post “looking for partner” requests, let others apply via chat, and promote accepted joiners into a shared **group** conversation.

## Conversation kinds

| Kind | Purpose |
|------|---------|
| `partner_group` | Created with the request; author is initial member; accepted joiners are added |
| `partner_application` | 1:1 chat between author and a pending joiner |
| `direct` | Normal DM (outside partner flow) |

## Flow

### 1. Author creates request

- UI: `CreatePartnerRequestScreen`, `EditablePartnerRequestComposer`
- DB: row in `partner_requests` + `group_conversation_id` set
- Author is participant of `partner_group`

### 2. Joiner taps Join / Message

- RPC: `join_partner_request` (see migrations `0017`, `0018`)
- Creates or reuses `partner_application` conversation
- Participant row: `partner_request_participants.status = 'pending'`
- Client rules: `evaluateJoin()` in `src/lib/rules/partner.ts`

### 3. Joiner must send a message

- Author **cannot** accept/decline until joiner has sent ≥1 message in the application chat
- Enforced in SQL: `respond_partner_join` checks `messages` table
- Client mirror: `evaluateRespondJoin()` — reason `joiner_has_not_messaged`

### 4. Author accepts or declines

- RPC: `respond_partner_join(request_id, user_id, accept boolean)`
- **Accept**: status → `accepted`, joiner added to group, notification sent
- **Decline**: status → `declined`, application chat hidden (`shouldShowApplicationConversation`)

### 5. Re-join

- Joining again is **idempotent** — same application conversation reused
- Accepted joiners reopen **group** chat (`partnerCardCTA` → `open_group`)

## Client denial reasons (`evaluateJoin`)

`not_authenticated`, `request_not_found`, `own_request`, `request_closed`, `request_expired`, `blocked`, `author_banned`, `user_banned`

## Key files

| File | Role |
|------|------|
| `src/lib/rules/partner.ts` | Pure join/respond/CTA rules |
| `src/features/partner-requests/queries.ts` | TanStack Query + mutations |
| `src/features/partner-requests/PartnerCard.tsx` | Feed card UI |
| `supabase/migrations/0018_partner_application_flow.sql` | `respond_partner_join` |
| `src/test/integration.spec.ts` | Full flow tests |
| `src/test/fakeServer.ts` | In-memory server for specs |

## Active request rule

`isRequestActive()` — status `open` and date not in the past (`src/lib/validation/dates.ts`).
