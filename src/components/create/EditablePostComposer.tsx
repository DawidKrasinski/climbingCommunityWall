import { useTranslation } from 'react-i18next';
import { Avatar } from '@/components/shared/Avatar';
import { useAuth } from '@/features/auth/AuthProvider';
import { EditableMediaZone } from './EditableMediaZone';

interface EditablePostComposerProps {
  content: string;
  onContentChange: (value: string) => void;
  location: string;
  onLocationChange: (value: string) => void;
  mediaFiles: File[];
  onMediaFilesChange: (files: File[]) => void;
}

export function EditablePostComposer({
  content,
  onContentChange,
  location,
  onLocationChange,
  mediaFiles,
  onMediaFilesChange,
}: EditablePostComposerProps) {
  const { t } = useTranslation();
  const { profile } = useAuth();

  return (
    <article className="rounded-2xl border border-border bg-card overflow-hidden shadow-sm">
      <header className="flex items-start gap-3 px-4 py-3 border-b border-border/80">
        <Avatar
          name={profile?.name ?? '?'}
          color={profile?.avatar_color ?? '#333'}
          size="sm"
        />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm truncate">{profile?.name ?? '—'}</p>
          <input
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder={t('create.postLocationPlaceholder')}
            className="w-full bg-transparent text-[11px] text-muted-foreground placeholder:text-muted-foreground/50 outline-none mt-0.5"
          />
        </div>
      </header>

      <div className="px-4 py-3">
        <textarea
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
          placeholder={t('create.postBodyPlaceholder')}
          rows={5}
          className="w-full bg-transparent text-sm leading-relaxed resize-none outline-none placeholder:text-muted-foreground/50 min-h-[120px] lg:min-h-[140px]"
        />
      </div>

      <EditableMediaZone
        files={mediaFiles}
        onChange={onMediaFilesChange}
        className="px-4 pb-4"
      />
    </article>
  );
}
