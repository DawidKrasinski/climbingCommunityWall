// ============================================================================
// MANDATORY edge-case suite.
// Consolidates malformed inputs, stress cases, simulated race conditions,
// invalid state transitions and security-bypass attempts across all systems.
// ============================================================================

import { describe, it, expect, beforeEach } from 'vitest';
import { FakeServer } from './fakeServer';
import { MessageOutbox } from '@/features/messaging/outbox';
import {
  partnerRequestSchema,
  reviewSchema,
  routeSchema,
  messageSchema,
  climbSchema,
  sanitizeText,
  LIMITS,
} from '@/lib/validation/schemas';
import { computeTrustScore } from '@/lib/trust';
import { isValidGrade } from '@/lib/validation/grades';

// ── Malformed inputs ────────────────────────────────────────────────────────
describe('edge: malformed inputs', () => {
  it('rejects null/undefined/empty across schemas without throwing', () => {
    expect(partnerRequestSchema.safeParse(undefined).success).toBe(false);
    expect(partnerRequestSchema.safeParse(null).success).toBe(false);
    expect(partnerRequestSchema.safeParse({}).success).toBe(false);
    expect(messageSchema.safeParse({}).success).toBe(false);
    expect(reviewSchema.safeParse({}).success).toBe(false);
  });

  it('rejects malformed grades and dates', () => {
    expect(partnerRequestSchema.safeParse({ title: 'x', grade_min: '99z' }).success).toBe(false);
    expect(partnerRequestSchema.safeParse({ title: 'x', date: '31-31-2026' }).success).toBe(false);
    expect(climbSchema.safeParse({ date: 'yesterday' }).success).toBe(false);
  });

  it('handles non-string grade input safely', () => {
    expect(isValidGrade(123 as unknown)).toBe(false);
    expect(isValidGrade({} as unknown)).toBe(false);
  });
});

// ── Stress / huge payloads ──────────────────────────────────────────────────
describe('edge: stress & huge payloads', () => {
  it('rejects oversized message payloads', () => {
    expect(messageSchema.safeParse({ body: 'a'.repeat(LIMITS.message + 1) }).success).toBe(false);
  });

  it('rejects oversized notes/titles', () => {
    expect(partnerRequestSchema.safeParse({ title: 'a'.repeat(500) }).success).toBe(false);
    expect(
      partnerRequestSchema.safeParse({ title: 'ok', notes: 'a'.repeat(LIMITS.longText + 1) })
        .success,
    ).toBe(false);
  });

  it('trust score stays bounded under spam-scale activity', () => {
    const score = computeTrustScore({
      reviewCount: 1e9,
      avgRating: 5,
      confirmedClimbs: 1e9,
      contributions: 1e9,
      certifications: 1e9,
      accountAgeDays: 1e9,
    });
    expect(score).toBeLessThanOrEqual(100);
    expect(score).toBeGreaterThanOrEqual(0);
  });
});

// ── Race conditions (simulated) ─────────────────────────────────────────────
describe('edge: race conditions', () => {
  it('two simultaneous joins still yield a single conversation', () => {
    const s = new FakeServer();
    s.addProfile('author');
    s.addProfile('joiner');
    const req = s.addRequest('author', { date: '2099-01-01' });
    // simulate concurrent calls resolving against shared state
    const c1 = s.joinRequest('joiner', req.id);
    const c2 = s.joinRequest('joiner', req.id);
    expect(c1).toBe(c2);
    expect(s.conversations).toHaveLength(1);
  });

  it('double-click message send dedupes by clientId', () => {
    const store = new Map<string, string>();
    const outbox = new MessageOutbox({
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => void store.set(k, v),
    });
    const base = {
      clientId: 'same',
      conversationId: 'c',
      senderId: 'me',
      body: 'hi',
      createdAt: '2026-06-25T00:00:00Z',
    };
    outbox.enqueue(base);
    outbox.enqueue(base); // double click
    expect(outbox.list()).toHaveLength(1);
  });

  it('concurrent confirmations remain idempotent', () => {
    const s = new FakeServer();
    s.addProfile('a');
    s.addProfile('b');
    const climb = s.logClimb('a', ['b']);
    s.confirmClimb('b', climb);
    s.confirmClimb('b', climb);
    expect(s.isClimbConfirmed(climb)).toBe(true);
  });
});

// ── Invalid state transitions ───────────────────────────────────────────────
describe('edge: invalid state transitions', () => {
  let s: FakeServer;
  beforeEach(() => {
    s = new FakeServer();
    s.addProfile('a');
    s.addProfile('b');
  });

  it('cannot review before a confirmed climb', () => {
    const climb = s.logClimb('a', ['b']);
    expect(s.isClimbConfirmed(climb)).toBe(false);
    expect(() => s.addReview('a', 'b', 5)).toThrowError('no_confirmed_climb');
  });

  it('cannot join a request after it transitions to closed', () => {
    const req = s.addRequest('a', { date: '2099-01-01' });
    req.status = 'closed';
    expect(() => s.joinRequest('b', req.id)).toThrowError('request_closed');
  });
});

// ── Security bypass attempts ────────────────────────────────────────────────
describe('edge: security bypass attempts', () => {
  let s: FakeServer;
  beforeEach(() => {
    s = new FakeServer();
    s.addProfile('a');
    s.addProfile('b');
  });

  it('self-review is rejected at the schema and rule level', () => {
    expect(
      reviewSchema.safeParse({
        reviewer_id: '11111111-1111-1111-1111-111111111111',
        reviewee_id: '11111111-1111-1111-1111-111111111111',
        climb_id: null,
        rating: 5,
      }).success,
    ).toBe(false);
    const climb = s.logClimb('a', ['b']);
    s.confirmClimb('b', climb);
    expect(() => s.addReview('a', 'a', 5)).toThrowError('self_review');
  });

  it('banned users cannot create reviews/joins', () => {
    s.profiles.get('a')!.banned = true;
    const req = s.addRequest('b', { date: '2099-01-01' });
    expect(() => s.joinRequest('a', req.id)).toThrowError('user_banned');
  });

  it('cannot fake a confirmed solo climb to gain trust', () => {
    expect(() => s.logClimb('a', ['a'])).toThrowError('self_tagged');
    expect(() => s.logClimb('a', [])).toThrowError('no_partners');
  });

  it('orphan routes are rejected (must belong to an area)', () => {
    expect(routeSchema.safeParse({ name: 'Sneaky Route' }).success).toBe(false);
  });

  it('SQL-injection-looking message content is stored as inert text', () => {
    const payload = "Robert'); DROP TABLE messages;--";
    const parsed = messageSchema.parse({ body: payload });
    expect(parsed.body).toBe(payload);
    // sanitize never executes anything; it only strips control chars
    expect(sanitizeText(payload)).toBe(payload);
  });

  it('blocked pair cannot review each other even with a confirmed climb', () => {
    const climb = s.logClimb('a', ['b']);
    s.confirmClimb('b', climb);
    s.block('a', 'b');
    expect(() => s.addReview('a', 'b', 5)).toThrowError('blocked');
  });
});
