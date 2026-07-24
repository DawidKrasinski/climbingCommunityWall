# Core product loop

## Goal

Connect climbers through **reputation and shared activity**, not followers or likes. The MVP loop is:

```
Landing → Auth → Onboarding → Feed
  → Create / browse partner request
  → Join + chat (application → group)
  → Log climb session + mutual confirmation
  → Review (gated by confirmed session)
  → Trust score on profile
```

## Steps (happy path)

1. **Landing / auth** — `src/features/auth/` (`LandingPage`, `AuthScreen`, `AuthProvider`, `guards.tsx`)
2. **Onboarding** — profile fields; `profile.onboarded` must be true before app shell
3. **Feed** — partner requests prioritized; see [feed.md](./feed.md)
4. **Partner request** — author creates request; group chat provisioned; see [partner-requests.md](./partner-requests.md)
5. **Join** — joiner gets 1:1 *application* chat; must message before author can accept
6. **Accept** — joiner added to *partner group* chat
7. **Log session** — `LogClimbScreen`, `src/features/climbs/`; rules in `src/lib/rules/sessions.ts`
8. **Confirm** — each participant confirms; session becomes trust-bearing when all confirm
9. **Review** — only after shared confirmed session; one review per climb per pair; see [sessions-and-reviews.md](./sessions-and-reviews.md)
10. **Trust** — `profiles.trust_score` = average rating × 10 (0 = no reviews yet)

## Key files

| Layer | Path |
|-------|------|
| Routes | `src/app/AppRoutes.tsx` |
| Auth guard | `src/features/auth/guards.tsx` |
| Partner rules | `src/lib/rules/partner.ts` |
| Session rules | `src/lib/rules/sessions.ts` |
| Review rules | `src/lib/rules/reviews.ts` |
| Trust (client) | `src/lib/trust.ts` |
| Trust (SQL) | `supabase/migrations/0013_review_only_trust_score.sql` |
| Integration test | `src/test/integration.spec.ts` |

## Tests

- `src/test/integration.spec.ts` — partner request → chat → accept flow
- `src/test/app.smoke.spec.tsx` — routing smoke
- `src/lib/rules/rules.test.ts` — pure rule unit tests
