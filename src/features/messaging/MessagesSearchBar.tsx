import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { Spinner } from '@/components/shared/EmptyState';
import { useAuth } from '@/features/auth/AuthProvider';
import { useIsDesktop } from '@/lib/useIsDesktop';
import { useChatPopups } from './ChatPopupContext';
import { findOrCreateDirectConversation, useMessageUserSearch } from './queries';

interface MessagesSearchBarProps {
  compact?: boolean;
  onSearchingChange?: (searching: boolean) => void;
}

export function MessagesSearchBar({ compact = false, onSearchingChange }: MessagesSearchBarProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();
  const queryClient = useQueryClient();
  const { userId } = useAuth();
  const { openConversation } = useChatPopups();
  const [query, setQuery] = useState('');
  const [opening, setOpening] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { results, isSearching, isLoading } = useMessageUserSearch(userId, query);

  useEffect(() => {
    onSearchingChange?.(isSearching);
  }, [isSearching, onSearchingChange]);

  const hasResults = isSearching && (results.fromChats.length > 0 || results.otherUsers.length > 0);
  const showEmpty = isSearching && !isLoading && results.fromChats.length === 0 && results.otherUsers.length === 0;

  async function openUser(otherUserId: string, conversationId: string | null) {
    if (!userId || opening) return;
    setOpening(otherUserId);
    setError(null);
    try {
      const id = conversationId ?? (await findOrCreateDirectConversation(userId, otherUserId));
      if (!conversationId) {
        await queryClient.invalidateQueries({ queryKey: ['conversations', userId] });
      }
      setQuery('');
      onSearchingChange?.(false);
      if (isDesktop) {
        openConversation(id);
      } else {
        navigate(`/messages/${id}`);
      }
    } catch {
      setError(t('messages.searchOpenError'));
    } finally {
      setOpening(null);
    }
  }

  return (
    <div
      className={`${compact ? 'px-2 pb-2' : 'px-4 pb-3'} ${
        isSearching ? 'flex-1 min-h-0 overflow-y-auto' : ''
      }`}
    >
      <div className="relative">
        <Search
          size={compact ? 12 : 13}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
        />
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setError(null);
          }}
          placeholder={t('messages.searchPlaceholder')}
          className={`w-full pl-9 pr-4 rounded-xl bg-muted text-foreground placeholder:text-muted-foreground border border-border outline-none focus:border-primary/50 ${
            compact ? 'py-1.5 text-xs' : 'py-2 text-sm'
          }`}
        />
      </div>

      {isSearching && isLoading && (
        <div className="pt-2">
          <Spinner />
        </div>
      )}

      {hasResults && (
        <div className={`pt-3 space-y-5 ${compact ? 'text-xs' : 'text-sm'}`}>
          {results.fromChats.length > 0 && (
            <section>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground px-1 mb-2">
                {t('messages.searchFromChats')}
              </p>
              <div className="space-y-3">
                {results.fromChats.map(({ profile, conversationId }) => (
                  <SearchResultRow
                    key={profile.id}
                    name={profile.name}
                    color={profile.avatar_color}
                    subtitle={profile.location ?? undefined}
                    busy={opening === profile.id}
                    compact={compact}
                    onClick={() => void openUser(profile.id, conversationId)}
                  />
                ))}
              </div>
            </section>
          )}
          {results.otherUsers.length > 0 && (
            <section>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground px-1 mb-2">
                {t('messages.searchOtherUsers')}
              </p>
              <div className="space-y-3">
                {results.otherUsers.map(({ profile }) => (
                  <SearchResultRow
                    key={profile.id}
                    name={profile.name}
                    color={profile.avatar_color}
                    subtitle={profile.location ?? undefined}
                    busy={opening === profile.id}
                    compact={compact}
                    onClick={() => void openUser(profile.id, null)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {showEmpty && (
        <p className="text-xs text-muted-foreground text-center pt-3">{t('messages.searchEmpty')}</p>
      )}

      {error && (
        <p className="text-xs text-destructive text-center pt-3">{error}</p>
      )}
    </div>
  );
}

function SearchResultRow({
  name,
  color,
  subtitle,
  busy,
  compact,
  onClick,
}: {
  name: string;
  color: string;
  subtitle?: string;
  busy: boolean;
  compact: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={`w-full flex items-center gap-3 rounded-2xl text-left active:opacity-80 disabled:opacity-50 ${
        compact ? 'p-2.5' : 'p-3'
      } border border-border bg-card`}
    >
      <Avatar name={name} color={color} size="sm" />
      <div className="flex-1 min-w-0">
        <span className="font-semibold truncate block">{name}</span>
        {subtitle && <span className="text-[11px] text-muted-foreground truncate block">{subtitle}</span>}
      </div>
      {busy && <span className="text-[10px] text-muted-foreground">…</span>}
    </button>
  );
}
