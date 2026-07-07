import { useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MapPin, Mountain, Sparkles, Users } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { TypeBadge } from '@/components/shared/TypeBadge';
import { SocialFeedCard } from '@/features/feed/SocialFeedCard';
import { useFeedEngagement } from '@/features/feed/engagementQueries';
import { relativeTime } from '@/lib/format';
import type { ProfileActivityItem } from '@/lib/profile/profileActivity';
import { useAuth } from '@/features/auth/AuthProvider';
import { useChatPopups } from '@/features/messaging/ChatPopupContext';
import { openPartnerRequestGroup } from '@/features/partner-requests/queries';
import { useProfileActivity } from './profileActivityQueries';

export function ProfileActivityList({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const { userId: viewerId } = useAuth();
  const { data: activity, isLoading } = useProfileActivity(userId);

  const socialItems = useMemo(
    () => (activity ?? []).filter((row) => row.kind === 'social').map((row) => row.item),
    [activity],
  );
  const { data: engagementMap } = useFeedEngagement(socialItems, viewerId);

  if (isLoading) return <Spinner label={t('common.loading')} />;

  if (!activity || activity.length === 0) {
    return <EmptyState icon={<Sparkles size={22} />} title={t('profile.activity.empty')} />;
  }

  return (
    <div className="space-y-3">
      {activity.map((row) => (
        <ProfileActivityRow
          key={row.key}
          row={row}
          engagementMap={engagementMap}
          language={i18n.language}
        />
      ))}
    </div>
  );
}

function ProfileActivityRow({
  row,
  engagementMap,
  language,
}: {
  row: ProfileActivityItem;
  engagementMap?: Map<string, import('@/features/feed/feedHelpers').FeedEngagement>;
  language: string;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { openConversation } = useChatPopups();

  if (row.kind === 'social') {
    return <SocialFeedCard item={row.item} engagementMap={engagementMap} />;
  }

  if (row.kind === 'route') {
    const route = row.route;
    return (
      <button
        type="button"
        onClick={() => navigate('/map')}
        className="w-full rounded-2xl border border-border bg-card p-4 text-left shadow-sm active:opacity-80"
      >
        <div className="flex items-start gap-3">
          <Mountain size={16} className="text-primary flex-shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm truncate">{route.name}</span>
              {route.grade && (
                <span className="font-mono text-xs text-primary flex-shrink-0">{route.grade}</span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">{t('profile.activity.route')}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {route.route_type && <TypeBadge type={route.route_type} />}
              <span className="text-[10px] text-muted-foreground">
                {relativeTime(row.created_at, language)}
              </span>
            </div>
          </div>
        </div>
      </button>
    );
  }

  const request = row.request;
  return (
    <button
      type="button"
      onClick={() => {
        void (async () => {
          try {
            const groupId =
              request.group_conversation_id ?? (await openPartnerRequestGroup(request.id));
            openConversation(groupId);
          } catch {
            // ignore — card is not critical path
          }
        })();
      }}
      className="w-full rounded-2xl border border-border bg-card p-4 text-left shadow-sm active:opacity-80"
    >
      <div className="flex items-start gap-3">
        <Users size={16} className="text-primary flex-shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <span className="font-semibold text-sm block truncate">
            {request.title || t('profile.activity.partnerRequest')}
          </span>
          {request.location_text && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
              <MapPin size={10} />
              <span className="truncate">{request.location_text}</span>
            </div>
          )}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {request.climbing_type && <TypeBadge type={request.climbing_type} />}
            <span className="text-[10px] text-muted-foreground">
              {relativeTime(row.created_at, language)}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
}
