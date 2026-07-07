import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ImagePlus, X, Film } from 'lucide-react';
import { validateMediaFile, resolveMediaUrl, isVideoMime, MEDIA_LIMITS } from '@/lib/media';

interface MediaUploadFieldProps {
  pendingFiles: File[];
  onPendingChange: (files: File[]) => void;
  existingPaths?: string[];
  onExistingChange?: (paths: string[]) => void;
  maxFiles?: number;
  allowVideo?: boolean;
}

export function MediaUploadField({
  pendingFiles,
  onPendingChange,
  existingPaths = [],
  onExistingChange,
  maxFiles = MEDIA_LIMITS.maxFilesPerEntity,
  allowVideo = true,
}: MediaUploadFieldProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const total = existingPaths.length + pendingFiles.length;
  const canAdd = total < maxFiles;

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const next = [...pendingFiles];
    for (const file of fileList) {
      if (next.length + existingPaths.length >= maxFiles) break;
      const v = validateMediaFile(file, { allowVideo });
      if (!v.ok) continue;
      next.push(file);
    }
    onPendingChange(next);
  }

  function removePending(index: number) {
    onPendingChange(pendingFiles.filter((_, i) => i !== index));
  }

  function removeExisting(path: string) {
    if (!onExistingChange) return;
    onExistingChange(existingPaths.filter((p) => p !== path));
  }

  const accept = allowVideo
    ? 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime'
    : 'image/jpeg,image/png,image/webp,image/gif';

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {existingPaths.map((path) => (
          <MediaThumb
            key={path}
            src={resolveMediaUrl(path)}
            isVideo={path.includes('.mp4') || path.includes('.webm') || path.includes('.mov')}
            onRemove={() => removeExisting(path)}
          />
        ))}
        {pendingFiles.map((file, i) => (
          <MediaThumb
            key={`${file.name}-${i}`}
            src={URL.createObjectURL(file)}
            isVideo={isVideoMime(file.type)}
            onRemove={() => removePending(i)}
          />
        ))}
        {canAdd && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="w-20 h-20 rounded-xl border border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground hover:border-primary/40 transition-colors"
          >
            <ImagePlus size={18} />
            <span className="text-[10px] font-medium">{t('media.add')}</span>
          </button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />
      <p className="text-[11px] text-muted-foreground">
        {t('media.hint', { max: maxFiles, imageMb: 8, videoMb: 50 })}
      </p>
    </div>
  );
}

function MediaThumb({
  src,
  isVideo,
  onRemove,
}: {
  src: string;
  isVideo: boolean;
  onRemove: () => void;
}) {
  return (
    <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-border bg-muted">
      {isVideo ? (
        <div className="w-full h-full flex items-center justify-center bg-black/80">
          <Film size={22} className="text-white/80" />
        </div>
      ) : (
        <img src={src} alt="" className="w-full h-full object-cover" />
      )}
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 flex items-center justify-center"
      >
        <X size={12} className="text-white" />
      </button>
    </div>
  );
}
