import { describe, it, expect } from 'vitest';
import { evaluateJoin, isRequestActive, type JoinContext } from './partner';
import { evaluateReview, normalizeRating, evaluateReviewUpdate, normalizeReviewContent } from './reviews';
import { isClimbConfirmed, evaluateLogClimb, canConfirm } from './climbs';

const NOW = new Date('2026-06-25T12:00:00Z');

function baseJoin(overrides: Partial<JoinContext> = {}): JoinContext {
  return {
    request: { id: 'r1', author_id: 'author', status: 'open', date: '2026-06-30' },
    viewerId: 'viewer',
    now: NOW,
    ...overrides,
  };
}

describe('evaluateJoin (partner matching)', () => {
  it('allows a clean join', () => {
    expect(evaluateJoin(baseJoin())).toMatchObject({ allowed: true });
  });

  it('blocks unauthenticated users', () => {
    expect(evaluateJoin(baseJoin({ viewerId: null })).reason).toBe('not_authenticated');
  });

  it('blocks joining your own request', () => {
    expect(evaluateJoin(baseJoin({ viewerId: 'author' })).reason).toBe('own_request');
  });

  it('blocks closed and cancelled requests', () => {
    expect(
      evaluateJoin(baseJoin({ request: { id: 'r', author_id: 'a', status: 'closed', date: null } }))
        .reason,
    ).toBe('request_closed');
    expect(
      evaluateJoin(
        baseJoin({ request: { id: 'r', author_id: 'a', status: 'cancelled', date: null } }),
      ).reason,
    ).toBe('request_closed');
  });

  it('blocks expired (past-dated) requests', () => {
    expect(
      evaluateJoin(
        baseJoin({ request: { id: 'r', author_id: 'a', status: 'open', date: '2026-06-24' } }),
      ).reason,
    ).toBe('request_expired');
  });

  it('treats re-joining as an idempotent no-op (reuses conversation)', () => {
    const d = evaluateJoin(baseJoin({ alreadyJoined: true }));
    expect(d.allowed).toBe(true);
    expect(d.alreadyJoined).toBe(true);
  });

  it('blocks when either user blocked the other', () => {
    expect(evaluateJoin(baseJoin({ blockedEitherWay: true })).reason).toBe('blocked');
  });

  it('blocks banned viewer and banned author', () => {
    expect(evaluateJoin(baseJoin({ viewerBanned: true })).reason).toBe('user_banned');
    expect(evaluateJoin(baseJoin({ authorBanned: true })).reason).toBe('author_banned');
  });

  it('treats a missing request as not found', () => {
    expect(evaluateJoin(baseJoin({ request: null })).reason).toBe('request_not_found');
  });
});

describe('isRequestActive', () => {
  it('open + future = active', () => {
    expect(isRequestActive({ status: 'open', date: '2026-06-30' }, NOW)).toBe(true);
    expect(isRequestActive({ status: 'open', date: null }, NOW)).toBe(true);
  });
  it('past or closed = inactive', () => {
    expect(isRequestActive({ status: 'open', date: '2026-06-01' }, NOW)).toBe(false);
    expect(isRequestActive({ status: 'closed', date: '2026-06-30' }, NOW)).toBe(false);
  });
});

describe('evaluateReview (reputation gating)', () => {
  it('requires a confirmed climb together', () => {
    expect(
      evaluateReview({ reviewerId: 'a', revieweeId: 'b', sharedConfirmedClimbIds: [] }).reason,
    ).toBe('no_confirmed_climb');
  });

  it('blocks self review', () => {
    expect(
      evaluateReview({ reviewerId: 'a', revieweeId: 'a', sharedConfirmedClimbIds: ['c1'] }).reason,
    ).toBe('self_review');
  });

  it('allows when a fresh confirmed climb exists', () => {
    const d = evaluateReview({ reviewerId: 'a', revieweeId: 'b', sharedConfirmedClimbIds: ['c1'] });
    expect(d.allowed).toBe(true);
    expect(d.climbId).toBe('c1');
  });

  it('prevents reviewing twice for the same climb', () => {
    const d = evaluateReview({
      reviewerId: 'a',
      revieweeId: 'b',
      sharedConfirmedClimbIds: ['c1'],
      existingReviewClimbIds: ['c1'],
    });
    expect(d.reason).toBe('already_reviewed_for_climb');
  });

  it('lets a user review again for a different confirmed climb', () => {
    const d = evaluateReview({
      reviewerId: 'a',
      revieweeId: 'b',
      sharedConfirmedClimbIds: ['c1', 'c2'],
      existingReviewClimbIds: ['c1'],
    });
    expect(d.allowed).toBe(true);
    expect(d.climbId).toBe('c2');
  });

  it('blocks banned reviewer and blocked pairs', () => {
    expect(
      evaluateReview({
        reviewerId: 'a',
        revieweeId: 'b',
        sharedConfirmedClimbIds: ['c1'],
        reviewerBanned: true,
      }).reason,
    ).toBe('reviewer_banned');
    expect(
      evaluateReview({
        reviewerId: 'a',
        revieweeId: 'b',
        sharedConfirmedClimbIds: ['c1'],
        blockedEitherWay: true,
      }).reason,
    ).toBe('blocked');
  });
});

describe('normalizeRating', () => {
  it('accepts 1..5', () => {
    [1, 2, 3, 4, 5].forEach((n) => expect(normalizeRating(n)).toBe(n));
  });
  it('rejects out of range and junk', () => {
    [0, 6, -1, 99, NaN, Infinity, 'x', null, undefined].forEach((n) =>
      expect(normalizeRating(n)).toBeNull(),
    );
  });
  it('rounds fractional ratings', () => {
    expect(normalizeRating(4.4)).toBe(4);
    expect(normalizeRating(4.6)).toBe(5);
  });
});

describe('evaluateReviewUpdate', () => {
  const review = { id: 'r1', reviewer_id: 'a' };

  it('allows the author to edit their review', () => {
    expect(evaluateReviewUpdate({ actorId: 'a', review })).toEqual({ allowed: true });
  });

  it('blocks other users, missing auth, and missing review', () => {
    expect(evaluateReviewUpdate({ actorId: 'b', review }).reason).toBe('not_owner');
    expect(evaluateReviewUpdate({ actorId: null, review }).reason).toBe('not_authenticated');
    expect(evaluateReviewUpdate({ actorId: 'a', review: null }).reason).toBe('not_found');
  });

  it('blocks banned reviewers', () => {
    expect(
      evaluateReviewUpdate({ actorId: 'a', review, reviewerBanned: true }).reason,
    ).toBe('reviewer_banned');
  });
});

describe('normalizeReviewContent', () => {
  it('normalizes rating, dedupes tags, and trims comment', () => {
    expect(
      normalizeReviewContent({
        rating: 4,
        tags: [' safe ', 'safe', 'ok'],
        comment: '  great  ',
      }),
    ).toEqual({ rating: 4, tags: ['safe', 'ok'], comment: 'great' });
  });

  it('returns null for invalid rating', () => {
    expect(normalizeReviewContent({ rating: 0 })).toBeNull();
  });

  it('treats blank comment as null', () => {
    expect(normalizeReviewContent({ rating: 3, comment: '   ' })?.comment).toBeNull();
  });
});

describe('climb confirmation', () => {
  it('requires >=2 participants all confirmed', () => {
    expect(isClimbConfirmed([{ user_id: 'a', confirmed: true }])).toBe(false);
    expect(
      isClimbConfirmed([
        { user_id: 'a', confirmed: true },
        { user_id: 'b', confirmed: false },
      ]),
    ).toBe(false);
    expect(
      isClimbConfirmed([
        { user_id: 'a', confirmed: true },
        { user_id: 'b', confirmed: true },
      ]),
    ).toBe(true);
  });

  it('rejects self-tagging, duplicates and empty partners', () => {
    expect(evaluateLogClimb({ loggerId: 'a', partnerIds: [] }).reason).toBe('no_partners');
    expect(evaluateLogClimb({ loggerId: 'a', partnerIds: ['a'] }).reason).toBe('self_tagged');
    expect(evaluateLogClimb({ loggerId: 'a', partnerIds: ['b', 'b'] }).reason).toBe(
      'duplicate_partners',
    );
    expect(evaluateLogClimb({ loggerId: 'a', partnerIds: ['b'] }).allowed).toBe(true);
  });

  it('only lets a user confirm their own participation', () => {
    expect(canConfirm({ user_id: 'a', confirmed: false }, 'a')).toBe(true);
    expect(canConfirm({ user_id: 'a', confirmed: false }, 'b')).toBe(false);
    expect(canConfirm(null, 'a')).toBe(false);
  });
});
