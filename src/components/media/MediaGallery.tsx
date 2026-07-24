import { resolveMediaUrl, isVideoPath } from '@/lib/media';

interface MediaGalleryProps {
  urls: string[];
  /** Full-width single tile when only one item */
  variant?: 'feed' | 'thumb';
}

/** Horizontal gallery of images / videos for feed cards and detail views. */
export function MediaGallery({ urls, variant = 'feed' }: MediaGalleryProps) {
  const items = urls.filter(Boolean);
  if (items.length === 0) return null;

  const single = items.length === 1;

  return (
    <div
      className={
        single
          ? 'rounded-xl overflow-hidden border border-border bg-muted'
          : 'flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide -mx-1 px-1'
      }
    >
      {items.map((path) => (
        <MediaTile key={path} path={path} single={single && variant === 'feed'} />
      ))}
    </div>
  );
}

function MediaTile({ path, single }: { path: string; single: boolean }) {
  const src = resolveMediaUrl(path);
  const isVideo = isVideoPath(path);

  const sizeClass = single
    ? 'w-full max-h-72 object-cover'
    : 'w-28 h-28 flex-shrink-0 object-cover rounded-xl border border-border';

  if (isVideo) {
    return (
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        className={`bg-black ${sizeClass}`}
      />
    );
  }

  return (
    <img
      src={src}
      alt=""
      className={sizeClass}
      loading="lazy"
    />
  );
}
