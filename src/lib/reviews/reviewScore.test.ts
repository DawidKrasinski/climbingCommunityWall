import { describe, it, expect } from 'vitest';
import { averageReviewRating, reviewScoreFromRatings } from './reviewScore';

describe('averageReviewRating', () => {
  it('returns 0 for no valid ratings', () => {
    expect(averageReviewRating([])).toBe(0);
    expect(averageReviewRating([0, 6, NaN])).toBe(0);
  });

  it('computes a simple mean of 1–5 star ratings', () => {
    expect(averageReviewRating([5])).toBe(5);
    expect(averageReviewRating([4, 5])).toBe(4.5);
    expect(averageReviewRating([3, 4, 5])).toBe(4);
    expect(averageReviewRating([1, 2, 3, 4, 5])).toBe(3);
  });

  it('ignores invalid ratings', () => {
    expect(averageReviewRating([5, 99, 5])).toBe(5);
  });
});

describe('reviewScoreFromRatings', () => {
  it('returns 0 without reviews', () => {
    expect(reviewScoreFromRatings([])).toBe(0);
  });

  it('stores average × 10 where 5 stars = 50 (5.0)', () => {
    expect(reviewScoreFromRatings([5])).toBe(50);
    expect(reviewScoreFromRatings([4, 5])).toBe(45);
    expect(reviewScoreFromRatings([3, 4, 5])).toBe(40);
  });

  it('updates when a review is edited', () => {
    expect(reviewScoreFromRatings([5, 3])).toBe(40);
    expect(reviewScoreFromRatings([5, 5])).toBe(50);
  });
});
