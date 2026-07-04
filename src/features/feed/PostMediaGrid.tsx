import { resolveMediaUrl, isVideoPath } from '@/lib/media';

interface PostMediaGridProps {
  urls: string[];
}

/** Post images with side padding; 1 full-width tile or 2–3 equal columns. */
export function PostMediaGrid({ urls }: PostMediaGridProps) {
  const items = urls.filter(Boolean).slice(0, 3);
  if (items.length === 0) return null;

  if (items.length === 1) {
    return (
      <div className="px-4 pb-3">
        <div className="rounded-xl overflow-hidden">
          <MediaTile path={items[0]} className="w-full max-h-80 object-cover" />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 pb-3">
      <div className={`grid gap-2.5 ${items.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {items.map((path) => (
          <div key={path} className="rounded-xl overflow-hidden">
            <MediaTile path={path} className="w-full aspect-square object-cover" />
          </div>
        ))}
      </div>
    </div>
  );
}

function MediaTile({ path, className }: { path: string; className: string }) {
  const src = resolveMediaUrl(path);
  const isVideo = isVideoPath(path);

  if (isVideo) {
    return (
      <video
        src={src}
        controls
        playsInline
        preload="metadata"
        className={`bg-black ${className}`}
      />
    );
  }

  return <img src={src} alt="" className={className} loading="lazy" />;
}
