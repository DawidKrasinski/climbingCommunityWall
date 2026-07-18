/**
 * Main home screen — partner requests + social feed (community / friends tabs).
 *
 * @see docs/feed.md
 */

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Mountain, Bell, Users, Sparkles, Search } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { PartnerCard } from '@/features/partner-requests/PartnerCard';
import { SocialFeedCard } from '@/features/feed/SocialFeedCard';
import { useSocialFeed } from '@/features/feed/socialQueries';
import { useFeedEngagement, useFriendIds } from '@/features/feed/engagementQueries';
import { toFeedSearchable } from '@/features/feed/feedHelpers';
import { friendIdSet, sortFeedItems, sortPartnersByContactHistory } from '@/lib/feed';
import {
  usePartnerRequests,
  useJoinPartnerRequest,
  openPartnerRequestGroup,
  type PartnerRequestWithAuthor,
} from '@/features/partner-requests/queries';
import { useAuth } from '@/features/auth/AuthProvider';
import { useChatPopups } from '@/features/messaging/ChatPopupContext';
import { CountBadge } from '@/components/shared/CountBadge';
import { useUnreadNotifications } from '@/features/notifications/useUnreadNotifications';
import type { ClimbingType } from '@/lib/supabase/database.types';

const TYPE_FILTERS: (ClimbingType | 'all')[] = ['all', 'sport', 'boulder', 'trad', 'indoor'];

type FeedTab = 'partners' | 'community' | 'friends';

export function FeedScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { data: partnerData, isLoading: partnersLoading } = usePartnerRequests(userId);
  const { data: socialData, isLoading: socialLoading } = useSocialFeed();
  const { data: friendIds = [] } = useFriendIds(userId);
  const { data: engagementMap } = useFeedEngagement(socialData ?? [], userId);
  const join = useJoinPartnerRequest();
  const { openConversation } = useChatPopups();
  const unreadAlerts = useUnreadNotifications();
  const [openingGroupId, setOpeningGroupId] = useState<string | null>(null);

  const [tab, setTab] = useState<FeedTab>('partners');
  const [type, setType] = useState<ClimbingType | 'all'>('all');
  const [search, setSearch] = useState('');

  const filteredPartners = useMemo(() => {
    let rows = partnerData ?? [];
    if (type !== 'all') rows = rows.filter((r) => r.climbing_type === type);
    return sortPartnersByContactHistory(rows, friendIdSet(friendIds));
  }, [partnerData, type, friendIds]);

  const socialFeedItems = useMemo(() => {
    const items = socialData ?? [];
    const enriched = items.map((item) => {
      const engagement = engagementMap?.get(`${item.kind}:${item.id}`) ?? {
        helpfulCount: 0,
        commentCount: 0,
        userHelpful: false,
      };
      return { item, searchable: toFeedSearchable(item, engagement) };
    });

    let rows = enriched;
    if (tab === 'friends') {
      const friends = friendIdSet(friendIds);
      rows = enriched.filter(
        (row) => row.searchable.authorId != null && friends.has(row.searchable.authorId),
      );
    }

    const sorted = sortFeedItems(
      rows.map((r) => r.searchable),
      search,
    );
    const order = new Map(sorted.map((s, i) => [`${s.kind}:${s.id}`, i]));
    return [...rows]
      .sort((a, b) => {
        const ka = `${a.item.kind}:${a.item.id}`;
        const kb = `${b.item.kind}:${b.item.id}`;
        return (order.get(ka) ?? 999) - (order.get(kb) ?? 999);
      })
      .map((r) => r.item);
  }, [socialData, tab, friendIds, search, engagementMap]);

  async function handleJoin(r: PartnerRequestWithAuthor) {
    try {
      const conversationId = await join.mutateAsync(r.id);
      openConversation(conversationId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  }

  async function handleOpenGroup(r: PartnerRequestWithAuthor) {
    setOpeningGroupId(r.id);
    try {
      const groupId = r.group_conversation_id ?? (await openPartnerRequestGroup(r.id));
      openConversation(groupId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t('partner.openGroupError'));
    } finally {
      setOpeningGroupId(null);
    }
  }

  function handleOpenPending(conversationId: string) {
    openConversation(conversationId);
  }

  const showSearch = tab === 'community' || tab === 'friends';

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="px-4 pt-5 pb-2 flex-shrink-0">
        <h1
          className="hidden lg:block font-bold text-xl mb-4"
          style={{ fontFamily: 'Barlow Condensed, sans-serif' }}
        >
          {t('nav.feed')}
        </h1>
        <div className="flex items-center justify-between mb-4 lg:hidden">
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
            >
              <Mountain size={16} className="text-white" />
            </div>
            <span
              className="font-bold text-lg"
              style={{ fontFamily: 'Barlow Condensed, sans-serif', letterSpacing: '0.01em' }}
            >
              {t('brand')}
            </span>
          </div>
          <button
            onClick={() => navigate('/notifications')}
            className="relative w-9 h-9 rounded-full bg-muted flex items-center justify-center"
            aria-label={t('nav.alerts')}
          >
            <Bell size={15} className="text-muted-foreground" />
            <CountBadge count={unreadAlerts} />
          </button>
        </div>

        <div className="flex gap-1.5 mb-3">
          {(['partners', 'community', 'friends'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTab(mode)}
              className="flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors"
              style={
                tab === mode
                  ? { background: 'linear-gradient(135deg,#f07030,#d95e20)', color: '#fff', borderColor: 'transparent' }
                  : { background: 'var(--muted)', color: 'var(--muted-foreground)', borderColor: 'var(--border)' }
              }
            >
              {t(`feed.tabs.${mode}`)}
            </button>
          ))}
        </div>

        {showSearch && (
          <div className="relative mb-3">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('feed.searchPlaceholder')}
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-muted text-sm text-foreground placeholder:text-muted-foreground border border-border outline-none focus:border-primary/50"
            />
          </div>
        )}

        {tab === 'partners' && (
          <>
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 scrollbar-hide">
              {TYPE_FILTERS.map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setType(tp)}
                  className="flex-shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors"
                  style={
                    type === tp
                      ? { background: 'rgba(240,112,48,0.12)', color: '#f07030', borderColor: 'rgba(240,112,48,0.35)' }
                      : { background: 'transparent', color: 'var(--muted-foreground)', borderColor: 'var(--border)' }
                  }
                >
                  {tp === 'all' ? t('common.all') : t(`climbingType.${tp}`)}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-4 space-y-3 pb-6">
        {tab === 'partners' ? (
          partnersLoading ? (
            <Spinner label={t('common.loading')} />
          ) : filteredPartners.length === 0 ? (
            <EmptyState
              icon={<Users size={22} />}
              title={t('feed.empty')}
              action={
                <button
                  type="button"
                  onClick={() => navigate('/requests/new')}
                  className="mt-1 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
                >
                  {t('partner.create.title')}
                </button>
              }
            />
          ) : (
            <>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {t('feed.lookingForPartner')} · {t('feed.requestCount', { count: filteredPartners.length })}
                </span>
              </div>
              {filteredPartners.map((r) => (
                <PartnerCard
                  key={r.id}
                  request={r}
                  onJoin={handleJoin}
                  onOpenGroup={handleOpenGroup}
                  onOpenPending={handleOpenPending}
                  joining={join.isPending}
                  openingGroup={openingGroupId === r.id}
                />
              ))}
            </>
          )
        ) : socialLoading ? (
          <Spinner label={t('common.loading')} />
        ) : socialFeedItems.length === 0 ? (
          <EmptyState
            icon={<Sparkles size={22} />}
            title={tab === 'friends' ? t('feed.social.emptyFriends') : t('feed.social.empty')}
            action={
              tab === 'friends' ? undefined : (
                <button
                  type="button"
                  onClick={() => navigate('/sessions/new')}
                  className="mt-1 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
                >
                  {t('create.session')}
                </button>
              )
            }
          />
        ) : (
          socialFeedItems.map((item) => (
            <SocialFeedCard
              key={`${item.kind}-${item.id}`}
              item={item}
              engagementMap={engagementMap}
            />
          ))
        )}
      </div>
    </div>
  );
}
