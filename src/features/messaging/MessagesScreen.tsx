import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { MessageCircle } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { relativeTime } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { useConversations } from './queries';

export function MessagesScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { data, isLoading } = useConversations(userId);
  const isDesktop = useIsDesktop();

  // On desktop the conversation list lives in the persistent right rail and
  // chats open as floating popups, so the main panel just shows a hint.
  if (isDesktop) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 pt-5 pb-3 flex-shrink-0">
          <h1 className="font-bold text-xl" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
            {t('messages.title')}
          </h1>
        </div>
        <EmptyState icon={<MessageCircle size={22} />} title={t('messages.deskHint')} />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-3 flex-shrink-0">
        <h1 className="font-bold text-xl" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('messages.title')}
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-2">
        {isLoading ? (
          <Spinner />
        ) : !data || data.length === 0 ? (
          <EmptyState icon={<MessageCircle size={22} />} title={t('messages.empty')} />
        ) : (
          data.map(({ conversation, other, lastMessage }) => (
            <button
              key={conversation.id}
              onClick={() => navigate(`/messages/${conversation.id}`)}
              className="w-full flex items-center gap-3 p-3 rounded-2xl border border-border bg-card text-left active:opacity-80"
            >
              <Avatar name={other?.name ?? '?'} color={other?.avatar_color ?? '#333'} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm truncate">{other?.name ?? '—'}</span>
                  {lastMessage && (
                    <span className="text-[10px] text-muted-foreground flex-shrink-0">
                      {relativeTime(lastMessage.created_at, i18n.language)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {lastMessage
                    ? `${lastMessage.sender_id === userId ? t('common.you') + ': ' : ''}${lastMessage.body}`
                    : '—'}
                </p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
