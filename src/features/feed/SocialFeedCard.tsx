import { useTranslation } from 'react-i18next';
import type { SocialFeedItem } from './socialQueries';
import { TypeBadge } from '@/components/shared/TypeBadge';
import { SocialPostCard } from './SocialPostCard';
import { getEngagement, useToggleHelpful } from './engagementQueries';
import type { FeedEngagement } from './feedHelpers';
import { useAuth } from '@/features/auth/AuthProvider';

interface SocialFeedCardProps {
  item: SocialFeedItem;
  engagementMap?: Map<string, FeedEngagement>;
  defaultCommentsOpen?: boolean;
}

export function SocialFeedCard({ item, engagementMap, defaultCommentsOpen }: SocialFeedCardProps) {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const toggleHelpful = useToggleHelpful(userId);
  const engagement = getEngagement(engagementMap, item.kind, item.id);

  function handleToggleHelpful() {
    void toggleHelpful.mutateAsync({
      kind: item.kind,
      id: item.id,
      marked: engagement.userHelpful,
    });
  }

  const common = {
    targetId: item.id,
    engagement,
    onToggleHelpful: handleToggleHelpful,
    togglingHelpful: toggleHelpful.isPending,
  };

  if (item.kind === 'post') {
    const post = item.data;
    return (
      <SocialPostCard
        category="post"
        author={post.author}
        createdAt={item.created_at}
        subtitle={post.location_text}
        content={post.content}
        media={post.media_urls ?? []}
        defaultCommentsOpen={defaultCommentsOpen}
        {...common}
      />
    );
  }

  if (item.kind === 'session') {
    const s = item.data;
    return (
      <SocialPostCard
        category="session"
        author={s.author}
        createdAt={item.created_at}
        subtitle={s.location_text}
        content={s.notes ?? s.title ?? undefined}
        media={s.media_urls ?? []}
        defaultCommentsOpen={defaultCommentsOpen}
        meta={
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            {s.climbing_type && <TypeBadge type={s.climbing_type} />}
            {s.grade && <span className="font-mono text-primary">{s.grade}</span>}
            <span>{new Date(s.date).toLocaleDateString()}</span>
            {s.confirmed && <span className="text-green-400">{t('climb.confirmed')}</span>}
          </div>
        }
        {...common}
      />
    );
  }

  if (item.kind === 'training') {
    const tr = item.data;
    return (
      <SocialPostCard
        category="training"
        author={tr.author}
        createdAt={item.created_at}
        subtitle={tr.title}
        content={tr.description ?? undefined}
        media={tr.media_urls ?? []}
        defaultCommentsOpen={defaultCommentsOpen}
        meta={
          <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
            <span className="capitalize text-purple-400">{tr.category}</span>
            <span>{new Date(tr.date).toLocaleDateString()}</span>
          </div>
        }
        {...common}
      />
    );
  }

  const e = item.data;
  return (
    <SocialPostCard
      category="event"
      author={e.author}
      createdAt={item.created_at}
      subtitle={e.location_text}
      content={e.description ?? e.title}
      media={e.media_urls ?? []}
      defaultCommentsOpen={defaultCommentsOpen}
      meta={
        <span className="text-xs text-muted-foreground">
          {new Date(e.date).toLocaleDateString()}
        </span>
      }
      {...common}
    />
  );
}
