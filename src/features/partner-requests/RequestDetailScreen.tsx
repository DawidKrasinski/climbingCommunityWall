import { useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, MapPin, Calendar, Target, MessageCircle, Shield, Users } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { TrustScore } from '@/components/shared/TrustScore';
import { TypeBadge } from '@/components/shared/TypeBadge';
import { Spinner } from '@/components/shared/EmptyState';
import { gradeRange } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { useChatPopups } from '@/features/messaging/ChatPopupContext';
import { usePartnerRequest, useJoinPartnerRequest } from './queries';

export function RequestDetailScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams();
  const { userId } = useAuth();
  const { data: request, isLoading } = usePartnerRequest(id);
  const join = useJoinPartnerRequest();
  const { openConversation } = useChatPopups();

  if (isLoading || !request) {
    return (
      <div className="flex flex-col h-full">
        <Header onBack={() => navigate(-1)} />
        <Spinner />
      </div>
    );
  }

  const grades = gradeRange(request.grade_min, request.grade_max);
  const isMine = request.author_id === userId;

  async function handleJoin() {
    if (!request) return;
    try {
      const conversationId = await join.mutateAsync(request.id);
      openConversation(conversationId); // popup on desktop, full route on mobile
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  }

  return (
    <div className="flex flex-col h-full">
      <Header onBack={() => navigate(-1)} title={t('partner.title')} />

      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        <button
          className="flex items-center gap-3 w-full text-left"
          onClick={() => navigate(`/profile/${request.author_id}`)}
        >
          <Avatar name={request.author.name} color={request.author.avatar_color} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold">{request.author.name}</span>
              {request.author.verified && <Shield size={12} className="text-green-400" />}
            </div>
            <span className="text-xs text-muted-foreground">{request.author.location}</span>
          </div>
          <TrustScore score={request.author.trust_score} size="md" />
        </button>

        {request.title && <h2 className="text-lg font-bold">{request.title}</h2>}

        <div className="rounded-2xl border border-border bg-card p-4 grid grid-cols-2 gap-y-3 gap-x-4">
          {request.location_text && (
            <Detail icon={<MapPin size={13} className="text-primary" />} label={request.location_text} />
          )}
          {request.date && (
            <Detail
              icon={<Calendar size={13} className="text-primary" />}
              label={new Date(request.date).toLocaleDateString()}
            />
          )}
          {grades && (
            <Detail
              icon={<Target size={13} className="text-muted-foreground" />}
              label={<span className="font-mono font-bold">{grades}</span>}
            />
          )}
          {request.group_size && (
            <Detail
              icon={<Users size={13} className="text-muted-foreground" />}
              label={t('partner.groupSize', { count: request.group_size })}
            />
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {request.climbing_type && <TypeBadge type={request.climbing_type} />}
          {request.has_gear && (
            <span className="text-[11px] px-2 py-0.5 rounded border border-border bg-muted text-muted-foreground">
              {t('partner.gear')}
            </span>
          )}
          {request.experience_level && (
            <span className="text-[11px] px-2 py-0.5 rounded border border-border bg-muted text-muted-foreground">
              {t(`experience.${request.experience_level}`)}
            </span>
          )}
        </div>

        {request.notes && (
          <p className="text-sm text-muted-foreground leading-relaxed">{request.notes}</p>
        )}
      </div>

      {!isMine && (
        <div className="px-4 pb-6 pt-2 flex-shrink-0 border-t border-border">
          <button
            onClick={handleJoin}
            disabled={join.isPending}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white flex items-center justify-center gap-2 transition-opacity active:opacity-75 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
          >
            <MessageCircle size={16} />
            {t('partner.join')}
          </button>
        </div>
      )}
    </div>
  );
}

function Header({ onBack, title }: { onBack: () => void; title?: string }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
      <button onClick={onBack} className="text-muted-foreground p-0.5">
        <ArrowLeft size={20} />
      </button>
      {title && (
        <h1 className="font-bold text-base" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {title}
        </h1>
      )}
    </div>
  );
}

function Detail({ icon, label }: { icon: React.ReactNode; label: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="flex-shrink-0">{icon}</span>
      <span className="truncate">{label}</span>
    </div>
  );
}
