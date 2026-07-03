import { useTranslation } from 'react-i18next';
import type { SocialFeedItem } from './socialQueries';
import { relativeTime } from '@/lib/format';
import { TypeBadge } from '@/components/shared/TypeBadge';
import { MediaGallery } from '@/components/media/MediaGallery';

export function SocialFeedCard({ item }: { item: SocialFeedItem }) {
  const { t, i18n } = useTranslation();

  if (item.kind === 'post') {
    const media = item.data.media_urls ?? [];
    return (
      <article className="rounded-2xl border border-border bg-card p-4 space-y-2 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-400">
            {t('feed.social.post')}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {relativeTime(item.created_at, i18n.language)}
          </span>
        </div>
        <p className="text-sm leading-relaxed">{item.data.content}</p>
        {item.data.location_text && (
          <p className="text-xs text-muted-foreground">{item.data.location_text}</p>
        )}
        <MediaGallery urls={media} />
      </article>
    );
  }

  if (item.kind === 'session') {
    const s = item.data;
    const media = s.media_urls ?? [];
    return (
      <article className="rounded-2xl border border-primary/25 bg-primary/5 p-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
            {t('feed.social.session')}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {relativeTime(item.created_at, i18n.language)}
          </span>
        </div>
        <p className="font-semibold text-sm">{s.location_text || s.title || t('climb.sessionTitle')}</p>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          {s.climbing_type && <TypeBadge type={s.climbing_type} />}
          {s.grade && <span className="font-mono text-primary">{s.grade}</span>}
          <span>{new Date(s.date).toLocaleDateString()}</span>
          {s.confirmed && <span className="text-green-400">{t('climb.confirmed')}</span>}
        </div>
        {s.notes && <p className="text-xs text-muted-foreground leading-relaxed">{s.notes}</p>}
        <MediaGallery urls={media} />
      </article>
    );
  }

  const e = item.data;
  const media = e.media_urls ?? [];
  return (
    <article className="rounded-2xl border border-cyan-500/25 bg-cyan-500/5 p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-cyan-400">
          {t('feed.social.event')}
        </span>
        <span className="text-[11px] text-muted-foreground">
          {relativeTime(item.created_at, i18n.language)}
        </span>
      </div>
      <p className="font-semibold text-sm">{e.title}</p>
      <p className="text-xs text-muted-foreground">
        {e.location_text} · {new Date(e.date).toLocaleDateString()}
      </p>
      {e.description && <p className="text-xs text-muted-foreground leading-relaxed">{e.description}</p>}
      <MediaGallery urls={media} />
    </article>
  );
}
