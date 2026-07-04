import { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MapPin, Shield, Award, CheckCircle, Star, ArrowLeft } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { TrustScore } from '@/components/shared/TrustScore';
import { Stars } from '@/components/shared/Stars';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { useAuth } from '@/features/auth/AuthProvider';
import { useProfile, useProfileStats, useCertifications } from './queries';
import { useReviewsFor, useReviewEligibility } from '@/features/reviews/queries';
import { formatMemberSince } from '@/lib/format';
import { ProfileActivityList } from './ProfileActivityList';
import { ProfileReviewSummary } from './ProfileReviewSummary';

type Tab = 'profile' | 'reviews' | 'stats' | 'certs';

export function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const [searchParams] = useSearchParams();
  const { userId } = useAuth();
  const targetId = routeId ?? userId ?? undefined;
  const isOwn = targetId === userId;

  const { data: profile, isLoading } = useProfile(targetId);
  const { data: stats } = useProfileStats(targetId);
  const { data: reviews } = useReviewsFor(targetId);
  const { data: certs } = useCertifications(targetId);
  const reviewEligibility = useReviewEligibility(userId ?? undefined, isOwn ? undefined : targetId);

  const [tab, setTab] = useState<Tab>('profile');

  useEffect(() => {
    const requested = searchParams.get('tab');
    if (requested === 'profile' || requested === 'reviews' || requested === 'stats' || requested === 'certs') {
      setTab(requested);
    }
  }, [searchParams]);

  if (isLoading || !profile) return <Spinner />;

  return (
    <div className="flex flex-col h-full overflow-y-auto pb-6">
      <div
        className="relative px-4 pt-6 pb-5"
        style={{ background: 'linear-gradient(160deg,#161b22 0%,#0d1117 100%)' }}
      >
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1522163182402-834f871fd851?w=800&h=300&fit=crop&auto=format)',
            backgroundSize: 'cover',
            backgroundPosition: 'center top',
          }}
        />

        {!isOwn && (
          <button onClick={() => navigate(-1)} className="relative text-muted-foreground mb-3 block">
            <ArrowLeft size={20} />
          </button>
        )}

        <div className="relative flex items-end gap-4">
          <Avatar name={profile.name} color={profile.avatar_color} size="xl" />
          <div className="flex-1 min-w-0 pb-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-lg">{profile.name}</h2>
              {profile.verified && (
                <span className="flex items-center gap-1 text-[11px] text-green-400 bg-green-400/10 px-2 py-0.5 rounded-full border border-green-400/20">
                  <Shield size={9} />
                  {t('common.verified')}
                </span>
              )}
            </div>
            {profile.location && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <MapPin size={10} />
                {profile.location}
              </div>
            )}
          </div>
          <TrustScore score={profile.trust_score} size="lg" />
        </div>

        {profile.bio && <p className="relative text-xs text-muted-foreground mt-3">{profile.bio}</p>}

        <div className="relative flex gap-2 mt-4">
          {profile.grades.sport && <GradeChip value={profile.grades.sport} label={t('onboarding.sport')} color="#f07030" />}
          {profile.grades.boulder && <GradeChip value={profile.grades.boulder} label={t('onboarding.boulder')} color="#a855f7" />}
          {profile.grades.trad && <GradeChip value={profile.grades.trad} label={t('onboarding.trad')} color="#f59e0b" />}
        </div>

        {!isOwn && (reviewEligibility.canCreate || reviewEligibility.canEdit) && (
          <div className="relative flex gap-2 mt-4">
            {reviewEligibility.canCreate && (
              <button
                onClick={() => navigate(`/reviews/new/${profile.id}`)}
                className="flex-1 py-2.5 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2"
                style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
              >
                <Star size={15} />
                {t('profile.leaveReview')}
              </button>
            )}
            {reviewEligibility.canEdit && reviewEligibility.latestReview && (
              <button
                onClick={() => navigate(`/reviews/edit/${reviewEligibility.latestReview!.id}`)}
                className={`py-2.5 rounded-xl font-semibold text-sm border border-border text-foreground flex items-center justify-center gap-2 ${
                  reviewEligibility.canCreate ? 'px-4' : 'flex-1'
                }`}
              >
                {t('profile.editReview')}
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-4 border-y border-border bg-card">
        <ProfileStat value={stats?.climbs ?? 0} label={t('profile.stats.climbs')} border />
        <ProfileStat value={stats?.partners ?? 0} label={t('profile.stats.partners')} border />
        <ProfileStat value={stats?.reviews ?? 0} label={t('profile.stats.reviews')} border />
        <ProfileStat
          value={formatMemberSince(profile.created_at, i18n.language)}
          label={t('profile.stats.memberSince')}
        />
      </div>

      <div className="flex border-b border-border bg-card">
        {(['profile', 'reviews', 'stats', 'certs'] as const).map((tb) => (
          <button
            key={tb}
            onClick={() => setTab(tb)}
            className={`flex-1 py-3 text-xs font-medium transition-colors ${
              tab === tb ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground'
            }`}
          >
            {t(`profile.tabs.${tb}`)}
          </button>
        ))}
      </div>

      <div className="px-4 pt-4 space-y-3">
        {tab === 'profile' && targetId && <ProfileActivityList userId={targetId} />}

        {tab === 'reviews' && (
          <>
            <ProfileReviewSummary trustScore={profile.trust_score} reviews={reviews} />
            {reviews && reviews.length > 0 ? (
              reviews.map((r) => (
                <div key={r.id} className="rounded-2xl border border-border bg-card p-4 space-y-2 shadow-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{r.reviewer?.name ?? '—'}</span>
                    <div className="flex items-center gap-2">
                      {r.reviewer_id === userId && (
                        <button
                          onClick={() => navigate(`/reviews/edit/${r.id}`)}
                          className="text-[11px] font-medium text-primary"
                        >
                          {t('profile.editReview')}
                        </button>
                      )}
                      <Stars count={r.rating} />
                    </div>
                  </div>
                  {r.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {r.tags.map((tag) => (
                        <span key={tag} className="text-[11px] px-2 py-0.5 bg-muted rounded-full text-muted-foreground">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {r.comment && <p className="text-xs text-muted-foreground italic">“{r.comment}”</p>}
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
              ))
            ) : (
              <EmptyState icon={<Star size={20} />} title={t('profile.noReviews')} />
            )}
          </>
        )}

        {tab === 'stats' && (
          <EmptyState icon={<Star size={20} />} title={t('profile.statsTab.empty')} />
        )}

        {tab === 'certs' &&
          (certs && certs.length > 0 ? (
            certs.map((c) => (
              <div key={c.id} className="flex items-center gap-3 p-3.5 rounded-2xl border border-border bg-card shadow-sm">
                <Award size={18} className="text-yellow-400 flex-shrink-0" />
                <span className="text-sm font-medium flex-1">{c.title}</span>
                {c.verification === 'verified' && <CheckCircle size={14} className="text-green-400" />}
              </div>
            ))
          ) : (
            <EmptyState icon={<Award size={20} />} title={t('profile.noCerts')} />
          ))}
      </div>
    </div>
  );
}

function GradeChip({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <div className="flex flex-col items-center bg-card/60 backdrop-blur-sm rounded-xl px-3 py-1.5 border border-border">
      <span className="font-mono font-bold text-sm" style={{ color }}>{value}</span>
      <span className="text-[10px] text-muted-foreground">{label}</span>
    </div>
  );
}

function ProfileStat({
  value,
  label,
  border,
}: {
  value: string | number;
  label: string;
  border?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-1 py-3.5 min-w-0 ${
        border ? 'border-r border-border' : ''
      }`}
    >
      <span className="font-bold tabular-nums leading-none text-center">{value}</span>
      <span className="text-[11px] text-muted-foreground text-center leading-tight px-0.5">{label}</span>
    </div>
  );
}
