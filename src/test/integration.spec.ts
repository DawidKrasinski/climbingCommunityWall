import { describe, it, expect, beforeEach } from 'vitest';
import { FakeServer } from './fakeServer';

describe('integration: partner request -> chat flow', () => {
  let s: FakeServer;
  beforeEach(() => {
    s = new FakeServer();
    s.addProfile('author');
    s.addProfile('joiner');
  });

  it('joining a request opens exactly one conversation', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    const conv = s.joinRequest('joiner', req.id);
    expect(conv).toBeTruthy();
    expect(s.conversations).toHaveLength(1);
  });

  it('joining the same request twice reuses the conversation (no duplicates)', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    const c1 = s.joinRequest('joiner', req.id);
    const c2 = s.joinRequest('joiner', req.id);
    expect(c1).toBe(c2);
    expect(s.conversations).toHaveLength(1);
  });

  it('cannot join own request', () => {
    const req = s.addRequest('author');
    expect(() => s.joinRequest('author', req.id)).toThrowError('own_request');
  });

  it('cannot join a closed request', () => {
    const req = s.addRequest('author', { status: 'closed' });
    expect(() => s.joinRequest('joiner', req.id)).toThrowError('request_closed');
  });

  it('cannot join an expired request', () => {
    const req = s.addRequest('author', { date: '2000-01-01' });
    expect(() => s.joinRequest('joiner', req.id)).toThrowError('request_expired');
  });

  it('blocked users cannot join each other', () => {
    const req = s.addRequest('author', { date: '2099-01-01' });
    s.block('author', 'joiner');
    expect(() => s.joinRequest('joiner', req.id)).toThrowError('blocked');
  });

  it('banned author makes the request unjoinable', () => {
    s.profiles.get('author')!.banned = true;
    const req = s.addRequest('author', { date: '2099-01-01' });
    expect(() => s.joinRequest('joiner', req.id)).toThrowError('author_banned');
  });
});

describe('integration: activity -> reputation flow', () => {
  let s: FakeServer;
  beforeEach(() => {
    s = new FakeServer();
    s.addProfile('a');
    s.addProfile('b');
  });

  it('reputation only updates after a climb is fully confirmed', () => {
    const climb = s.logClimb('a', ['b']);
    expect(s.isClimbConfirmed(climb)).toBe(false); // only logger auto-confirmed

    // reviewing before confirmation is blocked
    expect(() => s.addReview('a', 'b', 5)).toThrowError('no_confirmed_climb');

    s.confirmClimb('b', climb);
    expect(s.isClimbConfirmed(climb)).toBe(true);

    s.addReview('a', 'b', 5);
    expect(s.trustScore('b')).toBeGreaterThan(0);
  });

  it('duplicate confirmations are idempotent', () => {
    const climb = s.logClimb('a', ['b']);
    s.confirmClimb('b', climb);
    s.confirmClimb('b', climb); // no-op
    expect(s.climbs.get(climb)!.participants.filter((p) => p.confirmed)).toHaveLength(2);
  });

  it('prevents two reviews for the same confirmed climb', () => {
    const climb = s.logClimb('a', ['b']);
    s.confirmClimb('b', climb);
    s.addReview('a', 'b', 5);
    expect(() => s.addReview('a', 'b', 4)).toThrowError('already_reviewed_for_climb');
  });

  it('reviews from banned users do not affect trust', () => {
    const climb = s.logClimb('a', ['b']);
    s.confirmClimb('b', climb);
    s.addReview('a', 'b', 5);
    const before = s.trustScore('b');
    s.profiles.get('a')!.banned = true;
    const after = s.trustScore('b');
    expect(after).toBeLessThan(before);
  });

  it('trust score is deterministic across recomputations', () => {
    const climb = s.logClimb('a', ['b']);
    s.confirmClimb('b', climb);
    s.addReview('a', 'b', 4);
    expect(s.trustScore('b')).toBe(s.trustScore('b'));
  });

  it('recalculates average when a review is edited', () => {
    const climb = s.logClimb('a', ['b']);
    s.confirmClimb('b', climb);
    const reviewId = s.addReview('a', 'b', 3);
    expect(s.trustScore('b')).toBe(30);
    s.updateReview('a', reviewId, 5);
    expect(s.trustScore('b')).toBe(50);
  });
});

describe('integration: confirmation consistency', () => {
  it('a climb with a single participant never becomes confirmed', () => {
    const s = new FakeServer();
    s.addProfile('solo');
    // logging with no partners is rejected
    expect(() => s.logClimb('solo', [])).toThrowError('no_partners');
  });

  it('self-tagging is rejected (cannot fake a confirmed climb alone)', () => {
    const s = new FakeServer();
    s.addProfile('a');
    expect(() => s.logClimb('a', ['a'])).toThrowError('self_tagged');
  });
});
