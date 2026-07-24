import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { relativeTime } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { MessagesSearchBar } from './MessagesSearchBar';
import { ConversationPreview } from './ConversationPreview';
import { useConversations } from './queries';
import { useUnreadConversationIds } from './unreadQueries';
import { useChatPopups } from './ChatPopupContext';

const UNREAD_ROW_BG = 'rgba(240,112,48,0.08)';

/** Persistent right-hand conversation list on desktop. */
export function MessagesRail() {
  const { t, i18n } = useTranslation();
  const { userId } = useAuth();
  const { data, isLoading } = useConversations(userId);
  const unreadIds = useUnreadConversationIds(userId);
  const { openConversation, popups } = useChatPopups();
  const [searching, setSearching] = useState(false);

  return (
    <aside className="hidden lg:flex w-80 flex-shrink-0 flex-col border-l border-border bg-card/40">
      <div className="px-4 py-3 border-b border-border flex-shrink-0">
        <h2 className="font-bold text-base" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('messages.title')}
        </h2>
      </div>
      <MessagesSearchBar compact onSearchingChange={setSearching} />

      {!searching && (
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading ? (
          <Spinner />
        ) : !data || data.length === 0 ? (
          <EmptyState icon={<MessageCircle size={20} />} title={t('messages.empty')} />
        ) : (
          data.map(({ conversation, displayName, isGroup, other, lastMessage }) => {
            const active = popups.includes(conversation.id);
            const unread = unreadIds.has(conversation.id);
            return (
              <button
                key={conversation.id}
                onClick={() => openConversation(conversation.id)}
                className="w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors"
                style={{
                  background: active
                    ? 'rgba(240,112,48,0.1)'
                    : unread
                      ? UNREAD_ROW_BG
                      : 'transparent',
                }}
              >
                {isGroup ? (
                  <div className="w-8 h-8 rounded-full flex items-center justify-center bg-primary/15 text-primary flex-shrink-0">
                    <MessageCircle size={15} />
                  </div>
                ) : (
                  <Avatar name={other?.name ?? '?'} color={other?.avatar_color ?? '#333'} size="sm" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{displayName}</span>
                    {lastMessage && (
                      <span className="text-[10px] text-muted-foreground flex-shrink-0">
                        {relativeTime(lastMessage.created_at, i18n.language)}
                      </span>
                    )}
                  </div>
                  {lastMessage && (
                    <ConversationPreview
                      body={lastMessage.body}
                      senderId={lastMessage.sender_id}
                      userId={userId}
                      unread={unread}
                      youLabel={t('common.you')}
                    />
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
      )}
    </aside>
  );
}
