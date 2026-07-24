import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ImagePlus, X, Film } from 'lucide-react';
import { validateMediaFile, isVideoMime, MEDIA_LIMITS } from '@/lib/media';

interface EditableMediaZoneProps {
  files: File[];
  onChange: (files: File[]) => void;
  maxFiles?: number;
  allowVideo?: boolean;
  className?: string;
  emptyAspect?: string;
}

export function EditableMediaZone({
  files,
  onChange,
  maxFiles = MEDIA_LIMITS.maxFilesPerEntity,
  allowVideo = true,
  className = '',
  emptyAspect = 'aspect-[4/3]',
}: EditableMediaZoneProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const canAdd = files.length < maxFiles;

  const accept = allowVideo
    ? 'image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime'
    : 'image/jpeg,image/png,image/webp,image/gif';

  function addFiles(fileList: FileList | null) {
    if (!fileList) return;
    const next = [...files];
    for (const file of fileList) {
      if (next.length >= maxFiles) break;
      const v = validateMediaFile(file, { allowVideo });
      if (!v.ok) continue;
      next.push(file);
    }
    onChange(next);
  }

  function removeAt(index: number) {
    onChange(files.filter((_, i) => i !== index));
  }

  if (files.length === 0) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={`w-full ${emptyAspect} rounded-xl border-2 border-dashed border-border bg-muted/30 flex flex-col items-center justify-center gap-2 text-muted-foreground hover:border-primary/40 hover:bg-muted/50 transition-colors`}
        >
          <ImagePlus size={28} className="opacity-70" />
          <span className="text-xs font-medium">{t('create.addPhoto')}</span>
        </button>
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
      </div>
    );
  }

  return (
    <div className={className}>
      <div className={`grid gap-2 ${files.length === 1 ? 'grid-cols-1' : files.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}>
        {files.map((file, i) => (
          <MediaThumb
            key={`${file.name}-${i}`}
            src={URL.createObjectURL(file)}
            isVideo={isVideoMime(file.type)}
            onRemove={() => removeAt(i)}
            single={files.length === 1}
          />
        ))}
        {canAdd && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground hover:border-primary/40 transition-colors aspect-square min-h-[80px]"
          >
            <ImagePlus size={20} />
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
    </div>
  );
}

function MediaThumb({
  src,
  isVideo,
  onRemove,
  single,
}: {
  src: string;
  isVideo: boolean;
  onRemove: () => void;
  single: boolean;
}) {
  return (
    <div className={`relative rounded-xl overflow-hidden bg-muted ${single ? 'max-h-80' : 'aspect-square'}`}>
      {isVideo ? (
        <video src={src} className={`w-full object-cover ${single ? 'max-h-80' : 'h-full'}`} muted playsInline />
      ) : (
        <img src={src} alt="" className={`w-full object-cover ${single ? 'max-h-80' : 'h-full aspect-square'}`} />
      )}
      {isVideo && (
        <div className="absolute bottom-2 left-2 w-6 h-6 rounded-full bg-black/50 flex items-center justify-center">
          <Film size={12} className="text-white" />
        </div>
      )}
      <button
        type="button"
        onClick={onRemove}
        className="absolute top-2 right-2 w-7 h-7 rounded-full bg-black/60 flex items-center justify-center text-white active:opacity-80"
        aria-label="Remove"
      >
        <X size={14} />
      </button>
    </div>
  );
}
