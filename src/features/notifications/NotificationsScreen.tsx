import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Bell, CheckCircle, MessageCircle, Star, Mountain, TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/features/auth/AuthProvider';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { relativeTime } from '@/lib/format';
import { usePendingSessions, useConfirmSession } from '@/features/climbs/queries';
import { usePendingTagInvites, useRespondTagInvite } from '@/features/tags/queries';
import type { AppNotification } from '@/lib/supabase/database.types';

const iconFor: Record<string, React.ReactNode> = {
  invite: <Mountain size={14} className="text-primary" />,
  message: <MessageCircle size={14} className="text-blue-400" />,
  review: <Star size={14} className="text-yellow-400" />,
  confirm: <CheckCircle size={14} className="text-green-400" />,
  reaction: <TrendingUp size={14} className="text-purple-400" />,
  tag_invite: <Mountain size={14} className="text-orange-400" />,
};

export function NotificationsScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const qc = useQueryClient();

  const { data: pending } = usePendingSessions(userId);
  const confirm = useConfirmSession();
  const { data: tagInvites } = usePendingTagInvites(userId);
  const respondTag = useRespondTagInvite();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', userId],
    enabled: !!userId,
    queryFn: async (): Promise<AppNotification[]> => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', userId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as AppNotification[];
    },
  });

  // Mark all as read on view.
  useEffect(() => {
    if (!userId) return;
    void supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', userId)
      .eq('read', false)
      .then(() => qc.invalidateQueries({ queryKey: ['notifications', userId] }));
  }, [userId, qc]);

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
                <p className="text-sm">
                  <span className="font-semibold">{logger?.name ?? '—'}</span>{' '}
                  <span className="text-muted-foreground">
                    {t('climb.awaitingYou', { name: '' }).replace('{{name}} ', '')}
                  </span>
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
            {notifications.map((n) => (
              <button
                key={n.id}
                onClick={() => n.link && navigate(n.link)}
                className="w-full flex items-start gap-3 p-3.5 rounded-2xl border border-border bg-card text-left"
              >
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
                  {iconFor[n.type] ?? <Bell size={14} className="text-muted-foreground" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm leading-snug text-muted-foreground">{n.body}</p>
                  <span className="text-[11px] text-muted-foreground">
                    {relativeTime(n.created_at, i18n.language)}
                  </span>
                </div>
                {!n.read && <div className="w-2 h-2 rounded-full bg-primary flex-shrink-0 mt-2" />}
              </button>
            ))}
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
