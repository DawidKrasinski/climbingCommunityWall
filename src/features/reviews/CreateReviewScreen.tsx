import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, Star, ShieldAlert } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { useAuth } from '@/features/auth/AuthProvider';
import {
  useCanReview,
  useReviewById,
  useSubmitReview,
  useUpdateReview,
} from './queries';
import { useProfile } from '@/features/profile/queries';
import { evaluateReviewUpdate, normalizeReviewContent } from '@/lib/rules/reviews';

const TAG_KEYS = ['safe', 'communication', 'experienced', 'reliable', 'punctual', 'recommended'] as const;

type ReviewScreenProps = {
  mode: 'create' | 'edit';
};

export function ReviewScreen({ mode }: ReviewScreenProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId: targetId, reviewId } = useParams();
  const { userId } = useAuth();

  const isEdit = mode === 'edit';
  const { data: existing, isLoading: reviewLoading, error: reviewError } = useReviewById(
    isEdit ? reviewId : undefined,
  );
  const revieweeId = isEdit ? existing?.reviewee_id : targetId;

  const { data: target } = useProfile(revieweeId);
  const { data: climbId, isLoading: gateLoading } = useCanReview(
    isEdit ? null : userId,
    isEdit ? undefined : targetId,
  );
  const submit = useSubmitReview();
  const update = useUpdateReview();

  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<Set<string>>(new Set());
  const [comment, setComment] = useState('');
  const [prefilled, setPrefilled] = useState(false);

  useEffect(() => {
    if (!isEdit || !existing || prefilled) return;
    setRating(existing.rating);
    setTags(new Set(existing.tags));
    setComment(existing.comment ?? '');
    setPrefilled(true);
  }, [isEdit, existing, prefilled]);

  const editDecision = evaluateReviewUpdate({
    actorId: userId,
    review: existing ? { id: existing.id, reviewer_id: existing.reviewer_id } : null,
  });

  function toggleTag(label: string) {
    setTags((prev) => {
      const next = new Set(prev);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  }

  async function send() {
    const content = normalizeReviewContent({
      rating,
      tags: Array.from(tags),
      comment,
    });
    if (!userId || !content) return;

    try {
      if (isEdit) {
        if (!existing || !editDecision.allowed) return;
        await update.mutateAsync({
          id: existing.id,
          reviewer_id: userId,
          reviewee_id: existing.reviewee_id,
          ...content,
        });
        toast.success(t('review.updateSuccess'));
        navigate(`/profile/${existing.reviewee_id}`);
      } else {
        if (!targetId) return;
        await submit.mutateAsync({
          reviewer_id: userId,
          reviewee_id: targetId,
          session_id: climbId ?? null,
          ...content,
        });
        toast.success(t('review.success'));
        navigate(`/profile/${targetId}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  }

  const loading = isEdit ? reviewLoading : gateLoading;
  const pending = submit.isPending || update.isPending;

  const gated =
    !isEdit && !gateLoading && !climbId;
  const editDenied =
    isEdit && !reviewLoading && (!existing || !editDecision.allowed);

  const title = isEdit ? t('review.editTitle') : t('review.title');
  const submitLabel = isEdit ? t('review.update') : t('review.submit');

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
        <button onClick={() => navigate(-1)} className="text-muted-foreground p-0.5">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-bold text-base" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {title}
        </h1>
      </div>

      {loading ? (
        <Spinner />
      ) : gated ? (
        <EmptyState
          icon={<ShieldAlert size={22} />}
          title={t('review.gatedTitle')}
          body={t('review.gatedBody', { name: target?.name ?? '' })}
        />
      ) : editDenied ? (
        <EmptyState
          icon={<ShieldAlert size={22} />}
          title={t('review.editDeniedTitle')}
          body={t('review.editDeniedBody')}
        />
      ) : reviewError ? (
        <EmptyState
          icon={<ShieldAlert size={22} />}
          title={t('review.editDeniedTitle')}
          body={reviewError instanceof Error ? reviewError.message : 'Error'}
        />
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            {!isEdit && (
              <p className="text-xs text-muted-foreground">{t('review.subtitle')}</p>
            )}

            <div>
              <span className="text-xs font-medium text-muted-foreground">{t('review.rating')}</span>
              <div className="flex gap-2 mt-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} onClick={() => setRating(n)}>
                    <Star
                      size={30}
                      className={n <= rating ? 'text-yellow-400' : 'text-muted-foreground/30'}
                      fill={n <= rating ? '#facc15' : 'none'}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-muted-foreground">{t('review.tags')}</span>
              <div className="flex flex-wrap gap-2 mt-2">
                {TAG_KEYS.map((key) => {
                  const label = t(`review.tagOptions.${key}`);
                  const on = tags.has(label);
                  return (
                    <button
                      key={key}
                      onClick={() => toggleTag(label)}
                      className="px-3 py-1.5 rounded-full text-xs font-medium border transition-colors"
                      style={
                        on
                          ? { background: 'rgba(240,112,48,0.12)', color: '#f07030', borderColor: 'rgba(240,112,48,0.35)' }
                          : { borderColor: 'var(--border)', color: 'var(--muted-foreground)' }
                      }
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-muted-foreground">{t('review.comment')}</span>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder={t('review.commentPlaceholder')}
                rows={4}
                className="input resize-none mt-1.5"
              />
            </div>
          </div>

          <div className="px-4 pb-6 pt-2 flex-shrink-0 border-t border-border">
            <button
              onClick={send}
              disabled={rating === 0 || pending}
              className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
            >
              {submitLabel}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** @deprecated use ReviewScreen */
export function CreateReviewScreen() {
  return <ReviewScreen mode="create" />;
}

export function EditReviewScreen() {
  return <ReviewScreen mode="edit" />;
}
