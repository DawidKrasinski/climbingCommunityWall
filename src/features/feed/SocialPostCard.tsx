import { useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ThumbsUp, MessageCircle, Send } from 'lucide-react';
import { relativeTime } from '@/lib/format';
import { Avatar } from '@/components/shared/Avatar';
import type { Profile } from '@/lib/supabase/database.types';
import type { FeedTargetKind } from '@/lib/feed/searchFeed';
import { PostMediaGrid } from './PostMediaGrid';
import type { FeedEngagement } from './feedHelpers';
import { useAddFeedComment, useFeedComments } from './engagementQueries';
import { useAuth } from '@/features/auth/AuthProvider';

export type SocialPostCategory = FeedTargetKind;

const CATEGORY_STYLES: Record<SocialPostCategory, { border: string; bg: string }> = {
  post: { border: 'border-border', bg: 'bg-card' },
  session: { border: 'border-primary/35', bg: 'bg-primary/[0.06]' },
  training: { border: 'border-purple-500/35', bg: 'bg-purple-500/[0.06]' },
  event: { border: 'border-cyan-500/35', bg: 'bg-cyan-500/[0.06]' },
};

const FOOTER_ACTIVE: Record<SocialPostCategory, string> = {
  post: 'active:text-primary',
  session: 'active:text-primary',
  training: 'active:text-purple-400',
  event: 'active:text-cyan-400',
};

export interface SocialPostCardProps {
  category: SocialPostCategory;
  targetId: string;
  author: Profile | null;
  createdAt: string;
  subtitle?: string | null;
  content?: string | null;
  media?: string[];
  meta?: ReactNode;
  engagement: FeedEngagement;
  onToggleHelpful: () => void;
  togglingHelpful?: boolean;
  defaultCommentsOpen?: boolean;
}

export function SocialPostCard({
  category,
  targetId,
  author,
  createdAt,
  subtitle,
  content,
  media = [],
  meta,
  engagement,
  onToggleHelpful,
  togglingHelpful,
  defaultCommentsOpen = false,
}: SocialPostCardProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const [commentsOpen, setCommentsOpen] = useState(defaultCommentsOpen);
  const [draft, setDraft] = useState('');
  const style = CATEGORY_STYLES[category];

  const { data: comments = [] } = useFeedComments(category, targetId, commentsOpen);
  const addComment = useAddFeedComment(userId);

  async function submitComment() {
    if (!draft.trim()) return;
    await addComment.mutateAsync({ kind: category, id: targetId, body: draft });
    setDraft('');
  }

  return (
    <article className={`rounded-2xl border overflow-hidden shadow-sm ${style.border} ${style.bg}`}>
      <header className="flex items-start gap-3 px-4 py-3 border-b border-border/80">
        <button
          type="button"
          onClick={() => author && navigate(`/profile/${author.id}`)}
          className="flex-shrink-0 rounded-full active:opacity-80"
          aria-label={author?.name}
        >
          <Avatar name={author?.name ?? '?'} color={author?.avatar_color ?? '#333'} size="sm" />
        </button>
        <div className="flex-1 min-w-0">
          <button
            type="button"
            onClick={() => author && navigate(`/profile/${author.id}`)}
            className="font-semibold text-sm truncate block text-left active:opacity-80 w-full"
          >
            {author?.name ?? '—'}
          </button>
          {subtitle && (
            <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
          )}
        </div>
        <span className="text-[11px] text-muted-foreground flex-shrink-0 pt-0.5">
          {relativeTime(createdAt, i18n.language)}
        </span>
      </header>

      {(content || meta) && (
        <div className="px-4 py-3 space-y-2">
          {content && <p className="text-sm leading-relaxed whitespace-pre-wrap">{content}</p>}
          {meta}
        </div>
      )}

      <PostMediaGrid urls={media} />

      <footer className="flex items-center justify-end gap-4 px-4 py-2.5 border-t border-border/80">
        <button
          type="button"
          disabled={togglingHelpful}
          onClick={onToggleHelpful}
          className={`flex items-center gap-1.5 text-xs transition-colors disabled:opacity-50 ${
            engagement.userHelpful ? 'text-primary font-semibold' : `text-muted-foreground hover:opacity-80 ${FOOTER_ACTIVE[category]}`
          }`}
          aria-label={t('feed.social.helpful')}
        >
          <ThumbsUp size={16} className={engagement.userHelpful ? 'fill-current' : ''} />
          {t('feed.social.helpful')}
          <span className="tabular-nums">{engagement.helpfulCount}</span>
        </button>
        <button
          type="button"
          onClick={() => setCommentsOpen((v) => !v)}
          className={`flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:opacity-80 ${FOOTER_ACTIVE[category]} ${commentsOpen ? 'text-primary font-semibold' : ''}`}
          aria-label={t('feed.social.comment')}
        >
          <MessageCircle size={16} />
          {t('feed.social.comment')}
          {engagement.commentCount > 0 && (
            <span className="tabular-nums">{engagement.commentCount}</span>
          )}
        </button>
      </footer>

      {commentsOpen && (
        <div className="px-4 pb-3 border-t border-border/60 bg-background/40 space-y-3">
          {comments.length === 0 ? (
            <p className="text-xs text-muted-foreground pt-3">{t('feed.social.noComments')}</p>
          ) : (
            <ul className="pt-3 space-y-2.5 max-h-48 overflow-y-auto">
              {comments.map((c) => (
                <li key={c.id} className="flex gap-2">
                  <Avatar name={c.author?.name ?? '?'} color={c.author?.avatar_color ?? '#333'} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-semibold truncate">{c.author?.name ?? '—'}</span>
                      <span className="text-[10px] text-muted-foreground flex-shrink-0">
                        {relativeTime(c.created_at, i18n.language)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed mt-0.5">{c.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void submitComment()}
              placeholder={t('feed.social.commentPlaceholder')}
              className="flex-1 bg-muted rounded-full px-3 py-2 text-xs border border-border outline-none focus:border-primary/50"
            />
            <button
              type="button"
              onClick={() => void submitComment()}
              disabled={!draft.trim() || addComment.isPending}
              className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
              aria-label={t('feed.social.comment')}
            >
              <Send size={14} className="text-white" />
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
