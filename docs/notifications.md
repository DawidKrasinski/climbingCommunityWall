# Notifications

## Goal

Surface activity (messages, feed engagement, reviews, invites) with grouped list UI and optional toasts.

## Storage

Table: `notifications` — `type`, `actor_id`, `body`, `link`, `target_label`, `read`, `created_at`

## Types (examples)

| Type | Typical link | Notes |
|------|--------------|-------|
| `message` | `/messages/{id}` | Groupable |
| `reaction` | `/feed/{kind}/{id}` | “Helpful” on feed item |
| `comment` | `/feed/{kind}/{id}` | Comment on feed item |
| `review` | profile reviews tab | See `reviewNotification.ts` |
| `invite` | group chat | Partner accept |

## Grouping

`groupAdjacentNotifications()` in `src/lib/notifications/groupNotifications.ts`

- Adjacent rows with same `type` + `link` merge into one **group** row
- Groupable types: `reaction`, `comment`, `message`
- Actor list formatted via i18n (`formatActorList`)

## Display lines

`feedNotificationLines()` — picks copy for feed engagement vs review vs generic body  
Review-specific: `reviewNotificationLines()` in `reviewNotification.ts`

## Click navigation

`notificationClickPath()` — validates feed links via `parseFeedItemPath()` before navigating

## Realtime + toasts

- `IncomingNotificationHandler.tsx` — toast on new notification (when appropriate)
- `notificationRealtime.ts` — Supabase subscription
- Full list: `NotificationsScreen.tsx`

## Unread badge

`countUnreadNotifications()` — simple unread count for tab badge  
Hook: `useUnreadNotifications`

## Key files

| File | Role |
|------|------|
| `src/lib/notifications/groupNotifications.ts` | Grouping + formatting |
| `src/lib/notifications/feedNotification.ts` | Feed engagement copy + click path |
| `src/lib/notifications/reviewNotification.ts` | Review type |
| `src/features/notifications/NotificationsScreen.tsx` | List UI |

## Tests

- `src/lib/notifications/groupNotifications.test.ts`
- `src/lib/notifications/feedNotification.test.ts`
