import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MapPin, Calendar, Target, MessageCircle, Shield, Users, UserPlus } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { TrustScore } from '@/components/shared/TrustScore';
import { TypeBadge } from '@/components/shared/TypeBadge';
import { gradeRange } from '@/lib/format';
import { partnerCardCTA } from '@/lib/rules/partner';
import { useAuth } from '@/features/auth/AuthProvider';
import { MediaGallery } from '@/components/media/MediaGallery';
import type { PartnerRequestWithAuthor } from './queries';

export function PartnerCard({
  request,
  onJoin,
  onOpenGroup,
  onOpenPending,
  joining,
  openingGroup,
}: {
  request: PartnerRequestWithAuthor;
  onJoin: (r: PartnerRequestWithAuthor) => void;
  onOpenGroup: (r: PartnerRequestWithAuthor) => void;
  onOpenPending: (conversationId: string) => void;
  joining?: boolean;
  openingGroup?: boolean;
}) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const isMine = request.author_id === userId;
  const grades = gradeRange(request.grade_min, request.grade_max);
  const author = request.author;
  const pending = request.pending_joiners ?? [];
  const hasMeta = !!(request.location_text || request.date || grades);
  const cta = partnerCardCTA({
    isAuthor: isMine,
    viewerStatus: request.viewer_participant_status,
  });
  const showOpenGroup = cta === 'open_group';

  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-sm">
      {/* Author */}
      <div className="flex items-start justify-between gap-3 w-full">
        <button
          type="button"
          className="flex items-center gap-3 min-w-0 text-left flex-1"
          onClick={() => author && navigate(`/profile/${request.author_id}`)}
        >
          <Avatar name={author?.name ?? '?'} color={author?.avatar_color ?? '#333'} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm truncate">{author?.name ?? '—'}</span>
              {author?.verified && <Shield size={11} className="text-green-400 flex-shrink-0" />}
            </div>
            {author?.location && (
              <span className="text-xs text-muted-foreground">{author.location}</span>
            )}
          </div>
        </button>
        {author && <TrustScore score={author.trust_score} size="sm" />}
      </div>

      {/* Title + tags + notes */}
      {request.title && (
        <p className="text-base font-bold text-foreground leading-snug">{request.title}</p>
      )}

      {(request.climbing_type ||
        request.has_gear ||
        request.group_size ||
        request.participant_count > 0 ||
        request.notes) && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            {request.climbing_type && <TypeBadge type={request.climbing_type} />}
            {request.has_gear && (
              <span className="text-[11px] px-2 py-0.5 rounded border border-border bg-muted text-muted-foreground">
                {t('partner.gear')}
              </span>
            )}
            {request.group_size && (
              <span className="text-[11px] px-2 py-0.5 rounded border border-border bg-muted text-muted-foreground">
                {t('partner.groupSize', { count: request.group_size })}
              </span>
            )}
            {request.participant_count > 0 && (
              <span className="text-[11px] text-muted-foreground ml-auto flex items-center gap-1">
                <Users size={10} />
                {t('partner.respondents', { count: request.participant_count })}
              </span>
            )}
          </div>
          {request.notes && (
            <p className="text-xs text-muted-foreground leading-relaxed">{request.notes}</p>
          )}
        </div>
      )}

      {/* Photos */}
      {(request.media_urls?.length ?? 0) > 0 && <MediaGallery urls={request.media_urls} />}

      {/* Location · date · grade — prominent */}
      {hasMeta && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {request.location_text && (
            <HighlightMeta
              icon={<MapPin size={18} />}
              label={t('partner.create.location')}
              value={request.location_text}
            />
          )}
          {request.date && (
            <HighlightMeta
              icon={<Calendar size={18} />}
              label={t('partner.create.date')}
              value={new Date(request.date).toLocaleDateString(i18n.language, {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            />
          )}
          {grades && (
            <HighlightMeta
              icon={<Target size={18} />}
              label={t('partner.create.gradeRange')}
              value={grades}
              mono
            />
          )}
        </div>
      )}

      {isMine && pending.length > 0 && (
        <div className="rounded-xl border border-primary/25 bg-primary/5 p-3 space-y-2">
          <p className="text-xs font-semibold text-primary">
            {t('partner.pendingCount', { count: pending.length })}
          </p>
          {pending.map((joiner) => (
            <button
              key={joiner.user_id}
              type="button"
              onClick={() => joiner.conversation_id && onOpenPending(joiner.conversation_id)}
              disabled={!joiner.conversation_id}
              className="w-full flex items-center gap-2.5 p-2 rounded-lg bg-card border border-border text-left active:opacity-80 disabled:opacity-50"
            >
              <Avatar
                name={joiner.profile?.name ?? '?'}
                color={joiner.profile?.avatar_color ?? '#333'}
                size="sm"
              />
              <span className="flex-1 text-sm font-medium truncate">
                {joiner.profile?.name ?? t('partner.unknownJoiner')}
              </span>
              <UserPlus size={14} className="text-primary flex-shrink-0" />
            </button>
          ))}
        </div>
      )}

      {showOpenGroup ? (
        <button
          type="button"
          onClick={() => onOpenGroup(request)}
          disabled={openingGroup}
          className="w-full py-2.5 rounded-xl text-sm font-semibold text-center text-primary border border-primary/30 bg-primary/10 active:opacity-80 disabled:opacity-60"
        >
          {t('partner.openGroup')}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => onJoin(request)}
          disabled={joining}
          className="w-full py-2.5 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition-opacity active:opacity-75 disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
        >
          <MessageCircle size={15} />
          {t('partner.join')}
        </button>
      )}
    </div>
  );
}

function HighlightMeta({
  icon,
  label,
  value,
  mono,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-3 py-3 min-w-0">
      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground block">
          {label}
        </span>
        <p
          className={`text-sm font-bold text-foreground truncate leading-tight mt-0.5 ${mono ? 'font-mono' : ''}`}
        >
          {value}
        </p>
      </div>
    </div>
  );
}
