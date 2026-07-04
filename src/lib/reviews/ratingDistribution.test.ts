import { describe, expect, it } from 'vitest';
import { reviewRatingCounts, reviewRatingDistribution } from './ratingDistribution';

describe('reviewRatingCounts', () => {
  it('counts each star rating', () => {
    expect(reviewRatingCounts([5, 5, 4, 3, 1])).toEqual({
      5: 2,
      4: 1,
      3: 1,
      2: 0,
      1: 1,
    });
  });

  it('ignores invalid ratings', () => {
    expect(reviewRatingCounts([0, 6, Number.NaN])).toEqual({
      5: 0,
      4: 0,
      3: 0,
      2: 0,
      1: 0,
    });
  });
});

describe('reviewRatingDistribution', () => {
  it('returns rows from 5 to 1 with percentages', () => {
    const rows = reviewRatingDistribution([5, 5, 4, 1]);
    expect(rows.map((r) => r.stars)).toEqual([5, 4, 3, 2, 1]);
    expect(rows[0]).toEqual({ stars: 5, count: 2, percent: 50 });
    expect(rows[1]).toEqual({ stars: 4, count: 1, percent: 25 });
    expect(rows[4]).toEqual({ stars: 1, count: 1, percent: 25 });
  });

  it('returns zero percentages when there are no reviews', () => {
    expect(reviewRatingDistribution([]).every((r) => r.percent === 0 && r.count === 0)).toBe(true);
  });
});
