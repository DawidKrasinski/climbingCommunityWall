import { useMemo } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { Spinner, EmptyState } from '@/components/shared/EmptyState';
import type { FeedTargetKind } from '@/lib/feed/searchFeed';
import { useAuth } from '@/features/auth/AuthProvider';
import { SocialFeedCard } from './SocialFeedCard';
import { useFeedEngagement } from './engagementQueries';
import { useFeedItem } from './socialQueries';

const KINDS: FeedTargetKind[] = ['post', 'session', 'training', 'event'];

function parseKind(raw: string | undefined): FeedTargetKind | undefined {
  if (!raw) return undefined;
  return KINDS.includes(raw as FeedTargetKind) ? (raw as FeedTargetKind) : undefined;
}

/** Single feed item — opened from notification deep links. */
export function FeedPostScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { userId } = useAuth();
  const { kind: kindParam, id } = useParams();
  const kind = parseKind(kindParam);
  const { data: item, isLoading, isError } = useFeedItem(kind, id);
  const items = useMemo(() => (item ? [item] : []), [item]);
  const { data: engagementMap } = useFeedEngagement(items, userId);
  const openComments = (location.state as { openComments?: boolean } | null)?.openComments === true;

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-5 pb-3 flex-shrink-0 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="text-muted-foreground p-1"
          aria-label={t('common.back')}
        >
          <ArrowLeft size={20} />
        </button>
        <h1 className="font-bold text-xl" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('feed.postDetail')}
        </h1>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-6">
        {isLoading ? (
          <Spinner />
        ) : isError || !item ? (
          <EmptyState title={t('feed.postNotFound')} />
        ) : (
          <SocialFeedCard
            item={item}
            engagementMap={engagementMap}
            defaultCommentsOpen={openComments}
          />
        )}
      </div>
    </div>
  );
}
