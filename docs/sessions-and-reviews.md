# Sessions, reviews, and trust

## Domain rename (important)

Historically **climbs**; now:

| Old | Current |
|-----|---------|
| `climbs` | `climb_sessions` |
| `climb_participants` | `session_participants` |
| `LogClimbScreen` | still named “climb” in UI routes `/climbs/new`, `/sessions/new` |

A **session** is a shared climbing outing. **Activities** (`activities` table) are individual sends/routes within a session.

## Session confirmation

A session is **confirmed** (trust-bearing) when:

- ≥2 participants, and
- every participant has `confirmed = true`

Logic: `isSessionConfirmed()` in `src/lib/rules/sessions.ts`  
SQL trigger: `refresh_session_confirmation` / legacy `refresh_climb_confirmation` in migrations

## Logging a session

Client checks: `evaluateLogSession()` / `evaluateLogClimb()`

Denial reasons: `not_authenticated`, `banned`, `no_activities`, `no_partners`, `self_tagged`, `duplicate_partners`

UI: `src/features/climbs/LogClimbScreen.tsx`, `src/features/climbs/queries.ts`

## When a session must be created

`mustCreateSession()` returns true if:

1. User explicitly creates a session, or
2. Tagged users present, or
3. ≥2 users confirm shared activity

## Review gating

Reviews are **not** free-form ratings. `evaluateReview()` in `src/lib/rules/reviews.ts` requires:

1. Authenticated reviewer (not banned)
2. Not self-review
3. Not blocked either way
4. ≥1 **shared confirmed** session/climb id between reviewer and reviewee
5. No existing review from this reviewer for that climb id

Denial reasons: `not_authenticated`, `self_review`, `no_confirmed_climb`, `already_reviewed_for_climb`, `reviewer_banned`, `blocked`

UI: `CreateReviewScreen`, `src/features/reviews/queries.ts`  
SQL: `enforce_review_gating()` in migrations

## Trust score

**Current formula** (since migration `0013_review_only_trust_score.sql`):

```
trust_score = round(avg_rating × 10)   // 0..50
0 = no reviews yet
```

Client mirror: `computeTrustScore()` in `src/lib/trust.ts`

> **Note:** Root README still mentions an older weighted formula. Trust is **review-only** in code and DB today.

Display: `formatReviewScore(47)` → `"4.7"`, colors via `trustColor()`

## Key files

| File | Role |
|------|------|
| `src/lib/rules/sessions.ts` | Confirm + log rules |
| `src/lib/rules/reviews.ts` | Review gating + content normalize |
| `src/lib/trust.ts` | Score + display colors |
| `src/lib/reviews/reviewScore.ts` | Average from rating list |
| `supabase/migrations/0013_review_only_trust_score.sql` | SQL trust |
| `supabase/migrations/0005_domain_refactor.sql` | sessions + activities |

## Tests

- `src/lib/rules/rules.test.ts`
- `src/lib/trust.test.ts`
- `src/test/integration.spec.ts` (review after confirm)
