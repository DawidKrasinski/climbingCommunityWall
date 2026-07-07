import { describe, it, expect } from 'vitest';
import { computeTrustScore, trustColor, type TrustInputs } from './trust';

const ZERO: TrustInputs = {
  reviewCount: 0,
  avgRating: 0,
  confirmedClimbs: 0,
  contributions: 0,
  certifications: 0,
  accountAgeDays: 0,
};

describe('computeTrustScore', () => {
  it('returns 0 for a user with zero activity', () => {
    expect(computeTrustScore(ZERO)).toBe(0);
  });

  it('is deterministic for identical inputs', () => {
    const input: TrustInputs = {
      reviewCount: 7,
      avgRating: 4.5,
      confirmedClimbs: 12,
      contributions: 5,
      certifications: 2,
      accountAgeDays: 200,
    };
    const a = computeTrustScore(input);
    const b = computeTrustScore({ ...input });
    expect(a).toBe(b);
  });

  it('never exceeds 100 even with extreme/spam activity', () => {
    expect(
      computeTrustScore({
        reviewCount: 100000,
        avgRating: 5,
        confirmedClimbs: 100000,
        contributions: 100000,
        certifications: 100000,
        accountAgeDays: 100000,
      }),
    ).toBe(100);
  });

  it('never drops below 0', () => {
    expect(
      computeTrustScore({ ...ZERO, avgRating: 5, reviewCount: 5 }),
    ).toBeGreaterThanOrEqual(0);
  });

  it('treats negative / NaN / Infinity inputs as zero', () => {
    expect(
      computeTrustScore({
        reviewCount: -5,
        avgRating: -3,
        confirmedClimbs: Number.NaN,
        contributions: Number.POSITIVE_INFINITY,
        certifications: -1,
        accountAgeDays: -100,
      }),
    ).toBeGreaterThanOrEqual(0);
  });

  it('ignores avgRating when there are no reviews', () => {
    // avgRating 5 but reviewCount 0 must contribute nothing
    expect(computeTrustScore({ ...ZERO, avgRating: 5, reviewCount: 0 })).toBe(0);
  });

  it('lowers score for conflicting (mixed) reviews vs all-positive', () => {
    const allPositive = computeTrustScore({ ...ZERO, reviewCount: 10, avgRating: 5 });
    const mixed = computeTrustScore({ ...ZERO, reviewCount: 10, avgRating: 3 });
    expect(mixed).toBeLessThan(allPositive);
  });

  it('weights reviews most heavily (max 40 of 100)', () => {
    const reviewsOnly = computeTrustScore({ ...ZERO, reviewCount: 10, avgRating: 5 });
    expect(reviewsOnly).toBe(40);
  });

  it('saturates confirmed-climb contribution at the cap', () => {
    const at20 = computeTrustScore({ ...ZERO, confirmedClimbs: 20 });
    const above = computeTrustScore({ ...ZERO, confirmedClimbs: 9999 });
    expect(at20).toBe(25);
    expect(above).toBe(25);
  });
});

describe('trustColor', () => {
  it('maps score bands to colors', () => {
    expect(trustColor(90)).toBe('#22c55e');
    expect(trustColor(70)).toBe('#f59e0b');
    expect(trustColor(40)).toBe('#ef4444');
  });
});
