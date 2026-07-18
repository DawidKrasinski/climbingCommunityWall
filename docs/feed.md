# Feed

## Goal

Single screen combining **partner matching** and **community content** with search and friend filtering.

## Tabs (`FeedScreen`)

| Tab | Content |
|-----|---------|
| `partners` | Open partner requests (`partner_requests`), type filter (sport/boulder/…) |
| `community` | Social feed — posts, sessions, training, events |
| `friends` | Social feed filtered to friend author ids |

## Social feed merge

`useSocialFeed()` in `src/features/feed/socialQueries.ts` fetches **four tables** in parallel:

- `posts` — author via `author_id`
- `climb_sessions` — author via `logged_by`
- `training_sessions` — author via `user_id`
- `events` — author via `organizer_id`

Merged into discriminated union `SocialFeedItem` (`kind`: post | session | training | event), sorted by `created_at`.

## Engagement

`src/features/feed/engagementQueries.ts`

- **Helpful** reactions + comment counts per feed item
- Key: `{kind}:{id}` via `feedEngagementKey()` in `feedHelpers.ts`

## Search and sort

`src/lib/feed/searchFeed.ts`

- Empty query → newest first (`created_at` desc)
- With query → filter by text / author / subtitle; sort by **helpfulCount** then date

## Partner prioritization

`sortPartnersByContactHistory()` — requests from authors you already DM sort to the top (`src/lib/feed/partners.ts`).

Friends set: `friendIdSet()` from engagement/friend queries.

## Deep links to feed items

Path: `/feed/{kind}/{id}` where kind ∈ post | session | training | event

Helpers: `src/lib/feed/deepLink.ts`  
Detail screen: `FeedPostScreen`

## Key files

| File | Role |
|------|------|
| `src/features/feed/FeedScreen.tsx` | Main UI |
| `src/features/feed/socialQueries.ts` | Social feed query |
| `src/features/feed/feedHelpers.ts` | Map to searchable shape |
| `src/lib/feed/searchFeed.ts` | Filter + sort |
| `src/features/partner-requests/queries.ts` | Partner list |

## Tests

- `src/lib/feed/searchFeed.test.ts`
- `src/lib/feed/partners.test.ts`
