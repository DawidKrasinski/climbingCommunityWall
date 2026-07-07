import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Mountain, Bell, Users, Sparkles } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import { PartnerCard } from '@/features/partner-requests/PartnerCard';
import { SocialFeedCard } from '@/features/feed/SocialFeedCard';
import { useSocialFeed } from '@/features/feed/socialQueries';
import {
  usePartnerRequests,
  useJoinPartnerRequest,
  type PartnerRequestWithAuthor,
} from '@/features/partner-requests/queries';
import { useAuth } from '@/features/auth/AuthProvider';
import { useChatPopups } from '@/features/messaging/ChatPopupContext';
import type { ClimbingType } from '@/lib/supabase/database.types';

const TYPE_FILTERS: (ClimbingType | 'all')[] = ['all', 'sport', 'boulder', 'trad', 'indoor'];

export function FeedScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const { data: partnerData, isLoading: partnersLoading } = usePartnerRequests();
  const { data: socialData, isLoading: socialLoading } = useSocialFeed();
  const join = useJoinPartnerRequest();
  const { openConversation } = useChatPopups();

  const [tab, setTab] = useState<'social' | 'partners'>('social');
  const [scope, setScope] = useState<'partners' | 'local' | 'global'>('partners');
  const [type, setType] = useState<ClimbingType | 'all'>('all');

  const filteredPartners = useMemo(() => {
    let rows = partnerData ?? [];
    if (type !== 'all') rows = rows.filter((r) => r.climbing_type === type);
    if (scope === 'local' && profile?.location) {
      const city = profile.location.split(',')[0].trim().toLowerCase();
      rows = rows.filter((r) => (r.location_text ?? '').toLowerCase().includes(city));
    }
    return rows;
  }, [partnerData, type, scope, profile?.location]);

  async function handleJoin(r: PartnerRequestWithAuthor) {
    try {
      const conversationId = await join.mutateAsync(r.id);
      openConversation(conversationId);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-2 flex-shrink-0">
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
            className="w-9 h-9 rounded-full bg-muted flex items-center justify-center"
          >
            <Bell size={15} className="text-muted-foreground" />
          </button>
        </div>

        <div className="flex gap-2 mb-3">
          {(['social', 'partners'] as const).map((mode) => (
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

        {tab === 'partners' && (
          <>
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {(['partners', 'local', 'global'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setScope(f)}
                  className="flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors"
                  style={
                    scope === f
                      ? { background: 'rgba(240,112,48,0.15)', color: '#f07030', border: '1px solid rgba(240,112,48,0.35)' }
                      : { background: 'var(--muted)', color: 'var(--muted-foreground)' }
                  }
                >
                  {t(`feed.filters.${f}`)}
                </button>
              ))}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-0.5 mt-2.5 scrollbar-hide">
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
        {tab === 'social' ? (
          socialLoading ? (
            <Spinner label={t('common.loading')} />
          ) : (socialData ?? []).length === 0 ? (
            <EmptyState
              icon={<Sparkles size={22} />}
              title={t('feed.social.empty')}
              action={
                <button
                  type="button"
                  onClick={() => navigate('/sessions/new')}
                  className="mt-1 px-4 py-2 rounded-xl text-sm font-semibold text-white"
                  style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
                >
                  {t('create.session')}
                </button>
              }
            />
          ) : (
            (socialData ?? []).map((item) => <SocialFeedCard key={`${item.kind}-${item.id}`} item={item} />)
          )
        ) : partnersLoading ? (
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
              <PartnerCard key={r.id} request={r} onJoin={handleJoin} joining={join.isPending} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
