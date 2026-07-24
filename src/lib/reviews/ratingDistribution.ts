/**
 * Star histogram for profile review summary UI.
 */

export type StarRating = 5 | 4 | 3 | 2 | 1;

export const STAR_RATINGS_DESC: StarRating[] = [5, 4, 3, 2, 1];

export interface RatingDistributionRow {
  stars: StarRating;
  count: number;
  percent: number;
}

/** Count reviews per star rating (1–5). Invalid ratings are ignored. */
export function reviewRatingCounts(ratings: readonly number[]): Record<StarRating, number> {
  const counts: Record<StarRating, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const rating of ratings) {
    const rounded = Math.round(rating);
    if (rounded >= 1 && rounded <= 5) {
      counts[rounded as StarRating] += 1;
    }
  }
  return counts;
}

/** Distribution rows for 5→1 star progress bars. */
export function reviewRatingDistribution(ratings: readonly number[]): RatingDistributionRow[] {
  const counts = reviewRatingCounts(ratings);
  const total = STAR_RATINGS_DESC.reduce((sum, stars) => sum + counts[stars], 0);

  return STAR_RATINGS_DESC.map((stars) => ({
    stars,
    count: counts[stars],
    percent: total === 0 ? 0 : Math.round((counts[stars] / total) * 100),
  }));
}
