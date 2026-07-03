import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, Star, ShieldAlert } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { useAuth } from '@/features/auth/AuthProvider';
import { useCanReview, useSubmitReview } from './queries';
import { useProfile } from '@/features/profile/queries';

const TAG_KEYS = ['safe', 'communication', 'experienced', 'reliable', 'punctual', 'recommended'] as const;

export function CreateReviewScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId: targetId } = useParams();
  const { userId } = useAuth();
  const { data: target } = useProfile(targetId);
  const { data: climbId, isLoading: gateLoading } = useCanReview(userId, targetId);
  const submit = useSubmitReview();

  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<Set<string>>(new Set());
  const [comment, setComment] = useState('');

  function toggleTag(label: string) {
    setTags((prev) => {
      const next = new Set(prev);
      next.has(label) ? next.delete(label) : next.add(label);
      return next;
    });
  }

  async function send() {
    if (!userId || !targetId || rating === 0) return;
    try {
      await submit.mutateAsync({
        reviewer_id: userId,
        reviewee_id: targetId,
        session_id: climbId ?? null,
        rating,
        tags: Array.from(tags),
        comment: comment.trim() || null,
      });
      toast.success(t('review.success'));
      navigate(`/profile/${targetId}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
        <button onClick={() => navigate(-1)} className="text-muted-foreground p-0.5">
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-bold text-base" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('review.title')}
        </h1>
      </div>

      {gateLoading ? (
        <Spinner />
      ) : !climbId ? (
        <EmptyState
          icon={<ShieldAlert size={22} />}
          title={t('review.gatedTitle')}
          body={t('review.gatedBody', { name: target?.name ?? '' })}
        />
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
            <p className="text-xs text-muted-foreground">{t('review.subtitle')}</p>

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
              disabled={rating === 0 || submit.isPending}
              className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
            >
              {t('review.submit')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
