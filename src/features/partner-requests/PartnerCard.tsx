import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MapPin, Calendar, Target, MessageCircle, Shield } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { TrustScore } from '@/components/shared/TrustScore';
import { TypeBadge } from '@/components/shared/TypeBadge';
import { gradeRange } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { MediaGallery } from '@/components/media/MediaGallery';
import type { PartnerRequestWithAuthor } from './queries';

export function PartnerCard({
  request,
  onJoin,
  joining,
}: {
  request: PartnerRequestWithAuthor;
  onJoin: (r: PartnerRequestWithAuthor) => void;
  joining?: boolean;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const isMine = request.author_id === userId;
  const grades = gradeRange(request.grade_min, request.grade_max);
  const author = request.author;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-sm">
      <button
        className="flex items-start justify-between gap-3 w-full text-left"
        onClick={() => navigate(`/requests/${request.id}`)}
      >
        <div className="flex items-center gap-3 min-w-0">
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
        </div>
        {author && <TrustScore score={author.trust_score} size="sm" />}
      </button>

      {request.title && <p className="text-sm font-semibold text-foreground">{request.title}</p>}

      {(request.media_urls?.length ?? 0) > 0 && (
        <MediaGallery urls={request.media_urls} />
      )}

      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
        {request.location_text && (
          <Meta icon={<MapPin size={11} className="text-primary" />}>{request.location_text}</Meta>
        )}
        {request.date && (
          <Meta icon={<Calendar size={11} className="text-primary" />}>
            {new Date(request.date).toLocaleDateString()}
          </Meta>
        )}
        {grades && (
          <Meta icon={<Target size={11} className="text-muted-foreground" />}>
            <span className="font-mono font-bold text-foreground">{grades}</span>
          </Meta>
        )}
      </div>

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
          <span className="text-[11px] text-muted-foreground ml-auto">
            {t('partner.respondents', { count: request.participant_count })}
          </span>
        )}
      </div>

      {request.notes && <p className="text-xs text-muted-foreground leading-relaxed">{request.notes}</p>}

      {isMine ? (
        <div className="w-full py-2.5 rounded-xl text-sm text-center text-muted-foreground border border-border bg-muted/40">
          {t('partner.yourRequest')}
        </div>
      ) : (
        <button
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

function Meta({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
      <span className="flex-shrink-0">{icon}</span>
      <span className="truncate">{children}</span>
    </div>
  );
}
