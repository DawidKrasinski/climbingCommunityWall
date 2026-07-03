import { useTranslation } from 'react-i18next';
import { MessageCircle } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { relativeTime } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { useConversations } from './queries';
import { useChatPopups } from './ChatPopupContext';

/** Persistent right-hand conversation list on desktop. */
export function MessagesRail() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading } = useConversations(userId);
  const { openConversation, popups } = useChatPopups();

  return (
    <aside className="hidden lg:flex w-80 flex-shrink-0 flex-col border-l border-border bg-card/40">
      <div className="px-4 py-4 border-b border-border flex-shrink-0">
        <h2 className="font-bold text-base" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('messages.title')}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading ? (
          <Spinner />
        ) : !data || data.length === 0 ? (
          <EmptyState icon={<MessageCircle size={20} />} title={t('messages.empty')} />
        ) : (
          data.map(({ conversation, other, lastMessage }) => {
            const active = popups.includes(conversation.id);
            return (
              <button
                key={conversation.id}
                onClick={() => openConversation(conversation.id)}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors"
                style={{ background: active ? 'rgba(240,112,48,0.1)' : 'transparent' }}
              >
                <Avatar name={other?.name ?? '?'} color={other?.avatar_color ?? '#333'} size="sm" />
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
            );
          })
        )}
      </div>
    </aside>
  );
}
