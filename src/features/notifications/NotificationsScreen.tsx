import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Bell, CheckCircle, MessageCircle, Star, Mountain, ThumbsUp, MessageSquare } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/features/auth/AuthProvider';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { relativeTime } from '@/lib/format';
import { parseFeedItemPath } from '@/lib/feed/deepLink';
import { parseMessagePath } from '@/lib/messaging/deepLink';
import {
  groupAdjacentNotifications,
  notificationItemClickPath,
  notificationItemCreatedAt,
  notificationItemHasUnread,
  notificationItemIds,
  notificationItemLines,
  notificationItemType,
} from '@/lib/notifications/groupNotifications';
import { useChatPopups } from '@/features/messaging/ChatPopupContext';
import { usePendingSessions, useConfirmSession } from '@/features/climbs/queries';
import { usePendingTagInvites, useRespondTagInvite } from '@/features/tags/queries';
import {
  markNotificationRead,
  notificationsQueryKey,
  unreadNotificationsQueryKey,
} from '@/features/notifications/unreadQueries';
import type { AppNotification } from '@/lib/supabase/database.types';

const iconFor: Record<string, React.ReactNode> = {
  invite: <Mountain size={14} className="text-primary" />,
  message: <MessageCircle size={14} className="text-blue-400" />,
  review: <Star size={14} className="text-yellow-400" />,
  confirm: <CheckCircle size={14} className="text-green-400" />,
  reaction: <ThumbsUp size={14} className="text-primary" />,
  comment: <MessageSquare size={14} className="text-orange-400" />,
  tag_invite: <Mountain size={14} className="text-orange-400" />,
};

type NotificationWithActor = AppNotification & {
  actor: { name: string } | null;
};

export function NotificationsScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const isDesktop = useIsDesktop();
  const { openConversation } = useChatPopups();
  const qc = useQueryClient();

  const { data: pending } = usePendingSessions(userId);
  const confirm = useConfirmSession();
  const { data: tagInvites } = usePendingTagInvites(userId);
  const respondTag = useRespondTagInvite();

  const { data: notifications, isLoading } = useQuery({
    queryKey: notificationsQueryKey(userId),
    enabled: !!userId,
    queryFn: async (): Promise<NotificationWithActor[]> => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*, actor:profiles!notifications_actor_id_fkey(name)')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []).map((row) => ({
        ...(row as AppNotification),
        actor: (row as { actor?: { name: string } | null }).actor ?? null,
      }));
    },
  });

  async function openNotificationItem(item: ReturnType<typeof groupAdjacentNotifications>[number]) {
    const path = notificationItemClickPath(item);
    if (!path) return;

    if (userId && notificationItemHasUnread(item)) {
      const ids =
        item.kind === 'group'
          ? item.notifications.filter((n) => !n.read).map((n) => n.id)
          : [item.notification.id];

      await Promise.all(ids.map((id) => markNotificationRead(userId, id)));
      void qc.invalidateQueries({ queryKey: notificationsQueryKey(userId) });
      void qc.invalidateQueries({ queryKey: unreadNotificationsQueryKey(userId) });
    }

    const conversationId = parseMessagePath(path);
    if (conversationId && isDesktop) {
      openConversation(conversationId);
      return;
    }

    if (parseFeedItemPath(path)) {
      navigate(path, { state: { openComments: true } });
      return;
    }

    navigate(path);
  }

  const groupedNotifications = groupAdjacentNotifications(notifications ?? []);

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-3 flex-shrink-0">
        <h1 className="font-bold text-xl" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('notifications.title')}
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-2">
        {tagInvites && tagInvites.length > 0 && (
          <>
            <SectionLabel>{t('tags.pending', 'Tag requests')}</SectionLabel>
            {tagInvites.map((inv) => (
              <div key={inv.id} className="rounded-2xl border border-border bg-card p-3.5 space-y-2">
                <p className="text-sm text-muted-foreground">
                  {t('tags.invitedYou', 'Someone tagged you')} · {inv.target_type}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      respondTag.mutate({
                        inviteId: inv.id,
                        accept: true,
                        invite: inv,
                      })
                    }
                    className="flex-1 py-2 rounded-xl text-sm font-semibold text-white"
                    style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
                  >
                    {t('tags.accept', 'Accept')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      respondTag.mutate({
                        inviteId: inv.id,
                        accept: false,
                        invite: inv,
                      })
                    }
                    className="flex-1 py-2 rounded-xl text-sm font-semibold border border-border"
                  >
                    {t('tags.reject', 'Reject')}
                  </button>
                </div>
              </div>
            ))}
          </>
        )}

        {pending && pending.length > 0 && (
          <>
            <SectionLabel>{t('climb.pendingConfirm')}</SectionLabel>
            {pending.map(({ participant, session, logger }) => (
              <div
                key={participant.id}
                className="rounded-2xl border border-primary/20 bg-primary/5 p-3.5 space-y-2.5"
              >
                <p className="text-sm font-semibold">{logger?.name ?? '—'}</p>
                <p className="text-sm text-muted-foreground">
                  {t('climb.awaitingYou', { name: '' }).replace('{{name}} ', '')}
                </p>
                <div className="text-xs text-muted-foreground">
                  {session.location_text} · {new Date(session.date).toLocaleDateString()}
                  {session.grade ? ` · ${session.grade}` : ''}
                </div>
                <button
                  onClick={async () => {
                    await confirm.mutateAsync({ participantId: participant.id });
                    toast.success(t('climb.confirmed'));
                  }}
                  className="w-full py-2 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
                >
                  <CheckCircle size={14} />
                  {t('climb.confirm')}
                </button>
              </div>
            ))}
          </>
        )}

        {isLoading ? (
          <Spinner />
        ) : !notifications || notifications.length === 0 ? (
          pending && pending.length > 0 ? null : (
            <EmptyState icon={<Bell size={22} />} title={t('notifications.empty')} />
          )
        ) : (
          <>
            {pending && pending.length > 0 && <SectionLabel>{t('notifications.earlier')}</SectionLabel>}
            {groupedNotifications.map((item) => {
              const lines = notificationItemLines(item, t);
              const canOpen = notificationItemClickPath(item) !== null;
              const itemKey = notificationItemIds(item).join(':');
              const type = notificationItemType(item);
              return (
              <button
                key={itemKey}
                type="button"
                onClick={() => void openNotificationItem(item)}
                disabled={!canOpen}
                className="w-full flex items-start gap-3 p-3.5 rounded-2xl border border-border bg-card text-left disabled:opacity-80"
              >
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
                  {iconFor[type] ?? <Bell size={14} className="text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  {lines.actorName && (
                    <p className="font-semibold text-sm text-foreground leading-snug truncate flex items-center gap-1.5 min-w-0">
                      <span className="truncate">{lines.actorName}</span>
                      {notificationItemHasUnread(item) && (
                        <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0" aria-hidden />
                      )}
                    </p>
                  )}
                  {lines.actionText && (
                    <p className="text-sm text-muted-foreground leading-snug mt-0.5 line-clamp-2">
                      {lines.actionText}
                    </p>
                  )}
                  <span className="text-[11px] text-muted-foreground mt-1 block">
                    {relativeTime(notificationItemCreatedAt(item), i18n.language)}
                  </span>
                </div>
              </button>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider py-1">
      {children}
    </div>
  );
}
