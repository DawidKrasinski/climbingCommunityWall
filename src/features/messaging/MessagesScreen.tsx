import { Navigate, useNavigate } from 'react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MessageCircle } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { relativeTime } from '@/lib/format';
import { useAuth } from '@/features/auth/AuthProvider';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { MessagesSearchBar } from './MessagesSearchBar';
import { ConversationPreview } from './ConversationPreview';
import { useConversations } from './queries';
import { useUnreadConversationIds } from './unreadQueries';

const UNREAD_ROW_STYLE = {
  background: 'rgba(240,112,48,0.08)',
  borderColor: 'rgba(240,112,48,0.25)',
} as const;

const READ_ROW_STYLE = {
  background: 'var(--card)',
  borderColor: 'var(--border)',
} as const;

export function MessagesScreen() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const isDesktop = useIsDesktop();
  const { data, isLoading } = useConversations(userId);
  const unreadIds = useUnreadConversationIds(userId);
  const [searching, setSearching] = useState(false);

  if (isDesktop) {
    return <Navigate to="/feed" replace />;
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-1 flex-shrink-0">
        <h1 className="font-bold text-xl" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('messages.title')}
        </h1>
      </div>
      <MessagesSearchBar onSearchingChange={setSearching} />

      {!searching && (
        <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-2">
          {isLoading ? (
            <Spinner />
          ) : !data || data.length === 0 ? (
            <EmptyState icon={<MessageCircle size={22} />} title={t('messages.empty')} />
          ) : (
            data.map(({ conversation, displayName, isGroup, other, lastMessage }) => {
              const unread = unreadIds.has(conversation.id);
              return (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => navigate(`/messages/${conversation.id}`)}
                  className="w-full flex items-center gap-3 p-3 rounded-2xl border text-left active:opacity-80 transition-colors"
                  style={unread ? UNREAD_ROW_STYLE : READ_ROW_STYLE}
                >
                  {isGroup ? (
                    <div className="w-10 h-10 rounded-full flex items-center justify-center bg-primary/15 text-primary flex-shrink-0">
                      <MessageCircle size={18} />
                    </div>
                  ) : (
                    <Avatar name={other?.name ?? '?'} color={other?.avatar_color ?? '#333'} />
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
    </div>
  );
}
