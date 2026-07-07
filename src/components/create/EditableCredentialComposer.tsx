import { useTranslation } from 'react-i18next';
import { GraduationCap } from 'lucide-react';
import type { CredentialKind } from '@/lib/supabase/database.types';
import { EditableMediaZone } from './EditableMediaZone';

const KINDS: CredentialKind[] = ['course', 'achievement', 'safety_training', 'first_aid', 'external'];

interface EditableCredentialComposerProps {
  title: string;
  onTitleChange: (value: string) => void;
  issuer: string;
  onIssuerChange: (value: string) => void;
  issuedOn: string;
  onIssuedOnChange: (value: string) => void;
  kind: CredentialKind;
  onKindChange: (value: CredentialKind) => void;
  mediaFiles: File[];
  onMediaFilesChange: (files: File[]) => void;
}

export function EditableCredentialComposer({
  title,
  onTitleChange,
  issuer,
  onIssuerChange,
  issuedOn,
  onIssuedOnChange,
  kind,
  onKindChange,
  mediaFiles,
  onMediaFilesChange,
}: EditableCredentialComposerProps) {
  const { t } = useTranslation();

  return (
    <article className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      <div className="p-4 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border border-blue-500/25 bg-blue-500/12">
            <GraduationCap size={20} className="text-blue-500" />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <input
              value={title}
              onChange={(e) => onTitleChange(e.target.value)}
              placeholder={t('create.credentialTitlePlaceholder')}
              className="w-full bg-transparent font-semibold text-sm leading-snug outline-none placeholder:text-muted-foreground/50"
            />

            <div className="flex flex-wrap gap-1.5">
              {KINDS.map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => onKindChange(k)}
                  className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full border transition-colors"
                  style={
                    kind === k
                      ? { color: '#3b82f6', background: 'rgba(59,130,246,0.12)', borderColor: 'rgba(59,130,246,0.35)' }
                      : { borderColor: 'var(--border)', color: 'var(--muted-foreground)' }
                  }
                >
                  {t(`profile.experience.kind.${k}`)}
                </button>
              ))}
            </div>

            <input
              value={issuer}
              onChange={(e) => onIssuerChange(e.target.value)}
              placeholder={t('create.credentialIssuerPlaceholder')}
              className="w-full bg-transparent text-xs text-muted-foreground outline-none placeholder:text-muted-foreground/50"
            />

            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="text-foreground/70 flex-shrink-0">{t('profile.experience.issued')}:</span>
              <input
                type="date"
                value={issuedOn}
                onChange={(e) => onIssuedOnChange(e.target.value)}
                className="bg-transparent outline-none flex-1 min-w-0"
              />
            </label>
          </div>
        </div>
      </div>

      <EditableMediaZone
        files={mediaFiles}
        onChange={onMediaFilesChange}
        allowVideo={false}
        className="px-4 pb-4"
        emptyAspect="aspect-[3/2]"
      />
    </article>
  );
}
