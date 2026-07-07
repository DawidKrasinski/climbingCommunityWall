// ============================================================================
// Regression suite. Each test reproduces a specific bug found during the
// stability audit and locks in the fix so it can never silently return.
// ============================================================================

import { describe, it, expect } from 'vitest';
import { FakeServer } from './fakeServer';
import { evaluateJoin } from '@/lib/rules/partner';
import { computeTrustScore } from '@/lib/trust';
import { isValidGrade } from '@/lib/validation/grades';
import { partnerRequestSchema } from '@/lib/validation/schemas';

describe('regression', () => {
  // BUG: joining a request you already joined threw "already_joined" instead of
  // reusing the existing conversation (the SQL RPC is idempotent).
  it('BUG-001: re-joining a request is idempotent, not an error', () => {
    const s = new FakeServer();
    s.addProfile('author');
    s.addProfile('joiner');
    const req = s.addRequest('author', { date: '2099-01-01' });
    const a = s.joinRequest('joiner', req.id);
    const b = s.joinRequest('joiner', req.id);
    expect(a).toBe(b);
    expect(s.conversations).toHaveLength(1);

    const decision = evaluateJoin({
      request: { id: req.id, author_id: 'author', status: 'open', date: '2099-01-01' },
      viewerId: 'joiner',
      alreadyJoined: true,
    });
    expect(decision.allowed).toBe(true);
    expect(decision.alreadyJoined).toBe(true);
  });

  // BUG: isValidGrade accepted out-of-range boulder grades like V18/V99 because
  // it only checked the regex, not the numeric ceiling.
  it('BUG-002: out-of-range V grades are rejected', () => {
    expect(isValidGrade('V18')).toBe(false);
    expect(isValidGrade('V99')).toBe(false);
    expect(isValidGrade('V17')).toBe(true);
  });

  // BUG: trust score could be corrupted by NaN/Infinity/negative inputs.
  it('BUG-003: trust score is bounded & sanitized against bad inputs', () => {
    const score = computeTrustScore({
      reviewCount: Number.NaN,
      avgRating: Number.POSITIVE_INFINITY,
      confirmedClimbs: -10,
      contributions: Number.NaN,
      certifications: -1,
      accountAgeDays: -5,
    });
    expect(Number.isFinite(score)).toBe(true);
    expect(score).toBeGreaterThanOrEqual(0);
    expect(score).toBeLessThanOrEqual(100);
  });

  // BUG: avgRating contributed to trust even with zero reviews (phantom score).
  it('BUG-004: avgRating without reviews contributes nothing', () => {
    expect(
      computeTrustScore({
        reviewCount: 0,
        avgRating: 5,
        confirmedClimbs: 0,
        contributions: 0,
        certifications: 0,
        accountAgeDays: 0,
      }),
    ).toBe(0);
  });

  // BUG: partner requests accepted past dates and inverted grade ranges.
  it('BUG-005: partner request rejects past dates and inverted grade ranges', () => {
    expect(partnerRequestSchema.safeParse({ title: 'climb', date: '2000-01-01' }).success).toBe(
      false,
    );
    expect(
      partnerRequestSchema.safeParse({ title: 'proj', grade_min: '8a', grade_max: '6a' }).success,
    ).toBe(false);
  });
});
