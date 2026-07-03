import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MapPin, Shield, Award, CheckCircle, Star, ArrowLeft, LogOut, Mountain } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { TrustScore } from '@/components/shared/TrustScore';
import { Stars } from '@/components/shared/Stars';
import { TypeBadge } from '@/components/shared/TypeBadge';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { useAuth } from '@/features/auth/AuthProvider';
import { setLanguage, SUPPORTED_LANGUAGES, type Language } from '@/lib/i18n/config';
import { useProfile, useProfileStats, useCertifications } from './queries';
import { useReviewsFor } from '@/features/reviews/queries';
import { useClimbHistory } from '@/features/climbs/queries';
import { TRUST_WEIGHTS } from '@/lib/trust';

type Tab = 'stats' | 'reviews' | 'certs' | 'history';

export function ProfileScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { id: routeId } = useParams();
  const { userId, signOut } = useAuth();
  const targetId = routeId ?? userId ?? undefined;
  const isOwn = targetId === userId;

  const { data: profile, isLoading } = useProfile(targetId);
  const { data: stats } = useProfileStats(targetId);
  const { data: reviews } = useReviewsFor(targetId);
  const { data: certs } = useCertifications(targetId);
  const { data: history } = useClimbHistory(targetId);

  const [tab, setTab] = useState<Tab>('stats');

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

        {!isOwn && (
          <button
            onClick={() => navigate(`/reviews/new/${profile.id}`)}
            className="relative mt-4 w-full py-2.5 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2"
            style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
          >
            <Star size={15} />
            {t('profile.leaveReview')}
          </button>
        )}
      </div>

      <div className="grid grid-cols-4 border-y border-border bg-card">
        <Stat val={stats?.climbs ?? 0} label={t('profile.stats.climbs')} border />
        <Stat val={stats?.partners ?? 0} label={t('profile.stats.partners')} border />
        <Stat val={stats?.reviews ?? 0} label={t('profile.stats.reviews')} border />
        <Stat val={stats?.routes ?? 0} label={t('profile.stats.routes')} />
      </div>

      <div className="flex border-b border-border bg-card">
        {(['stats', 'reviews', 'certs', 'history'] as Tab[]).map((tb) => (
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
        {tab === 'stats' && (
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="text-sm font-semibold mb-3">
              {t('profile.trustScore')} · {profile.trust_score}
            </div>
            <div className="flex items-center gap-4">
              <TrustScore score={profile.trust_score} size="lg" />
              <div className="flex-1 space-y-2">
                <TrustBar label={t('profile.stats.reviews')} pct={Math.min(100, ((stats?.reviews ?? 0) / 10) * 100)} weight={TRUST_WEIGHTS.reviews} />
                <TrustBar label={t('climb.confirmed')} pct={Math.min(100, ((stats?.climbs ?? 0) / 20) * 100)} weight={TRUST_WEIGHTS.confirmedClimbs} />
                <TrustBar label={t('profile.stats.routes')} pct={Math.min(100, ((stats?.routes ?? 0) / 15) * 100)} weight={TRUST_WEIGHTS.contributions} />
              </div>
            </div>
          </div>
        )}

        {tab === 'reviews' &&
          (reviews && reviews.length > 0 ? (
            reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border border-border bg-card p-4 space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{r.reviewer?.name ?? '—'}</span>
                  <Stars count={r.rating} />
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
          ))}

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

        {tab === 'history' &&
          (history && history.length > 0 ? (
            history.map(({ session, partners, activities }) => (
              <div key={session.id} className="rounded-2xl border border-border bg-card p-4 space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{session.location_text || session.title || '—'}</span>
                  {session.grade && <span className="font-mono font-bold text-primary text-sm">{session.grade}</span>}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {session.climbing_type && <TypeBadge type={session.climbing_type} />}
                  <span className="text-[11px] text-muted-foreground">{new Date(session.date).toLocaleDateString()}</span>
                  {activities.length > 0 && (
                    <span className="text-[11px] text-muted-foreground">{activities.length} sends</span>
                  )}
                  {session.confirmed && (
                    <span className="text-[11px] text-green-400 flex items-center gap-1 ml-auto">
                      <CheckCircle size={11} />
                      {t('climb.confirmed')}
                    </span>
                  )}
                </div>
                {partners.length > 0 && (
                  <div className="text-[11px] text-muted-foreground">
                    {partners.map((p) => p.name).join(', ')}
                  </div>
                )}
              </div>
            ))
          ) : (
            <EmptyState icon={<Mountain size={20} />} title={t('profile.noHistory')} />
          ))}
      </div>

      {isOwn && (
        <div className="px-4 pt-5 space-y-3">
          <div className="rounded-2xl border border-border bg-card p-4">
            <div className="text-sm font-semibold mb-2">{t('profile.language')}</div>
            <div className="flex gap-2">
              {SUPPORTED_LANGUAGES.map((lng) => (
                <button
                  key={lng}
                  onClick={() => setLanguage(lng as Language)}
                  className="px-3 py-1.5 rounded-full text-xs font-medium border transition-colors uppercase"
                  style={
                    i18n.language === lng
                      ? { background: 'rgba(240,112,48,0.12)', color: '#f07030', borderColor: 'rgba(240,112,48,0.35)' }
                      : { borderColor: 'var(--border)', color: 'var(--muted-foreground)' }
                  }
                >
                  {lng}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold text-destructive border border-border"
          >
            <LogOut size={15} />
            {t('auth.signOut')}
          </button>
        </div>
      )}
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

function Stat({ val, label, border }: { val: number; label: string; border?: boolean }) {
  return (
    <div className={`flex flex-col items-center py-3.5 ${border ? 'border-r border-border' : ''}`}>
      <span className="font-bold">{val}</span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
}

function TrustBar({ label, pct, weight }: { label: string; pct: number; weight: number }) {
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between">
        <span className="text-[11px] text-muted-foreground">{label}</span>
        <span className="text-[11px] font-mono text-muted-foreground">{weight}%</span>
      </div>
      <div className="h-1 bg-muted rounded-full overflow-hidden">
        <div className="h-full bg-green-400 rounded-full" style={{ width: `${Math.round(pct)}%` }} />
      </div>
    </div>
  );
}
