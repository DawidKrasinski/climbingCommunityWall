import { describe, it, expect } from 'vitest';
import {
  computeTrustScore,
  formatReviewScore,
  hasReviewScore,
  trustColor,
  type TrustInputs,
} from './trust';

const ZERO: TrustInputs = { reviewCount: 0, avgRating: 0 };

describe('computeTrustScore', () => {
  it('returns 0 without at least one review', () => {
    expect(computeTrustScore(ZERO)).toBe(0);
    expect(computeTrustScore({ reviewCount: 0, avgRating: 5 })).toBe(0);
  });

  it('returns average rating scaled by 10', () => {
    expect(computeTrustScore({ reviewCount: 3, avgRating: 4.5 })).toBe(45);
    expect(computeTrustScore({ reviewCount: 1, avgRating: 5 })).toBe(50);
    expect(computeTrustScore({ reviewCount: 2, avgRating: 3.2 })).toBe(32);
  });

  it('is deterministic for identical inputs', () => {
    const input: TrustInputs = { reviewCount: 7, avgRating: 4.5 };
    expect(computeTrustScore(input)).toBe(computeTrustScore({ ...input }));
  });

  it('never exceeds 50 (5.0)', () => {
    expect(computeTrustScore({ reviewCount: 100, avgRating: 99 })).toBe(50);
  });

  it('never drops below 0', () => {
    expect(computeTrustScore({ reviewCount: 1, avgRating: -3 })).toBe(0);
  });

  it('treats invalid counts and ratings safely', () => {
    expect(computeTrustScore({ reviewCount: Number.NaN, avgRating: 4 })).toBe(0);
    expect(computeTrustScore({ reviewCount: 2, avgRating: Number.NaN })).toBe(0);
  });

  it('ignores climbs, contributions, and account age (reviews only)', () => {
    expect(computeTrustScore({ reviewCount: 5, avgRating: 4 })).toBe(40);
  });
});

describe('formatReviewScore', () => {
  it('formats stored tenths as one decimal', () => {
    expect(formatReviewScore(47)).toBe('4.7');
    expect(formatReviewScore(50)).toBe('5.0');
  });
});

describe('hasReviewScore', () => {
  it('is false for zero or invalid stored values', () => {
    expect(hasReviewScore(0)).toBe(false);
    expect(hasReviewScore(Number.NaN)).toBe(false);
  });

  it('is true when a score exists', () => {
    expect(hasReviewScore(40)).toBe(true);
  });
});

describe('trustColor', () => {
  it('maps anchor ratings to the expected palette', () => {
    expect(trustColor(10)).toBe('#ef4444'); // 1.0 red
    expect(trustColor(20)).toBe('#ef4444'); // 2.0 red
    expect(trustColor(25)).toBe('#f97316'); // 2.5 red-orange
    expect(trustColor(30)).toBe('#f59e0b'); // 3.0 orange
    expect(trustColor(35)).toBe('#eab308'); // 3.5 yellow
    expect(trustColor(40)).toBe('#a3e635'); // 4.0 greenish-yellow
    expect(trustColor(45)).toBe('#22c55e'); // 4.5 green
    expect(trustColor(50)).toBe('#2dd4bf'); // 5.0 mint
  });

  it('interpolates between anchor colors', () => {
    expect(trustColor(22)).not.toBe(trustColor(20));
    expect(trustColor(22)).not.toBe(trustColor(25));
  });
});
