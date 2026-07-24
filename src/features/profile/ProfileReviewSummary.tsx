import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { TrustScore } from '@/components/shared/TrustScore';
import { reviewRatingDistribution } from '@/lib/reviews/ratingDistribution';
import { hasReviewScore } from '@/lib/trust';
import type { ReviewWithAuthor } from '@/features/reviews/queries';

interface ProfileReviewSummaryProps {
  trustScore: number;
  reviews: ReviewWithAuthor[] | undefined;
}

export function ProfileReviewSummary({ trustScore, reviews }: ProfileReviewSummaryProps) {
  const { t } = useTranslation();
  const distribution = useMemo(
    () => reviewRatingDistribution((reviews ?? []).map((r) => r.rating)),
    [reviews],
  );
  const reviewCount = reviews?.length ?? 0;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex gap-4 items-center">
        <div className="flex-shrink-0 flex flex-col items-center gap-2">
          <div className="text-sm font-semibold self-start">{t('profile.reviewScore')}</div>
          {hasReviewScore(trustScore) ? (
            <TrustScore score={trustScore} size="xl" />
          ) : (
            <p className="text-xs text-muted-foreground">{t('profile.reviewScoreEmpty')}</p>
          )}
        </div>

        {reviewCount > 0 && (
          <div className="flex-1 min-w-0 space-y-1.5">
            {distribution.map(({ stars, count, percent }) => (
              <div key={stars} className="flex items-center gap-2">
                <span className="flex items-center gap-0.5 w-8 flex-shrink-0 text-[11px] text-muted-foreground tabular-nums">
                  {stars}
                  <Star size={10} className="fill-yellow-400 text-yellow-400" />
                </span>
                <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-yellow-400 transition-all"
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <span className="w-4 text-[10px] text-muted-foreground tabular-nums text-right flex-shrink-0">
                  {count}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
