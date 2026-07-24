import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Calendar, Target } from 'lucide-react';
import { Avatar } from '@/components/shared/Avatar';
import { useAuth } from '@/features/auth/AuthProvider';
import type { ClimbingType, ExperienceLevel } from '@/lib/supabase/database.types';
import { EditableMediaZone } from './EditableMediaZone';

const TYPES: ClimbingType[] = ['sport', 'boulder', 'trad', 'indoor', 'multipitch'];
const LEVELS: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced', 'expert'];

export interface PartnerRequestDraft {
  title: string;
  location: string;
  type: ClimbingType | '';
  gradeMin: string;
  gradeMax: string;
  date: string;
  experience: ExperienceLevel | '';
  groupSize: string;
  hasGear: boolean;
  notes: string;
}

interface EditablePartnerRequestComposerProps {
  form: PartnerRequestDraft;
  onChange: <K extends keyof PartnerRequestDraft>(key: K, value: PartnerRequestDraft[K]) => void;
  mediaFiles: File[];
  onMediaFilesChange: (files: File[]) => void;
}

export function EditablePartnerRequestComposer({
  form,
  onChange,
  mediaFiles,
  onMediaFilesChange,
}: EditablePartnerRequestComposerProps) {
  const { t } = useTranslation();
  const { profile } = useAuth();

  return (
    <article className="rounded-2xl border border-border bg-card p-4 space-y-4 shadow-sm">
      <div className="flex items-center gap-3">
        <Avatar name={profile?.name ?? '?'} color={profile?.avatar_color ?? '#333'} />
        <div className="min-w-0">
          <p className="font-semibold text-sm truncate">{profile?.name ?? '—'}</p>
          {profile?.location && (
            <p className="text-xs text-muted-foreground truncate">{profile.location}</p>
          )}
        </div>
      </div>

      <input
        value={form.title}
        onChange={(e) => onChange('title', e.target.value)}
        placeholder={t('partner.create.titlePlaceholder')}
        className="w-full bg-transparent text-base font-bold text-foreground leading-snug outline-none placeholder:text-muted-foreground/50"
      />

      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {TYPES.map((tp) => (
            <Chip
              key={tp}
              active={form.type === tp}
              onClick={() => onChange('type', form.type === tp ? '' : tp)}
            >
              {t(`climbingType.${tp}`)}
            </Chip>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Chip active={form.hasGear} onClick={() => onChange('hasGear', !form.hasGear)}>
            {t('partner.create.hasGear')}
          </Chip>
        </div>

        <textarea
          value={form.notes}
          onChange={(e) => onChange('notes', e.target.value)}
          placeholder={t('partner.create.notesPlaceholder')}
          rows={2}
          className="w-full bg-transparent text-xs text-muted-foreground leading-relaxed resize-none outline-none placeholder:text-muted-foreground/50"
        />
      </div>

      <EditableMediaZone files={mediaFiles} onChange={onMediaFilesChange} />

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <EditableMetaBox
          icon={<MapPin size={18} />}
          label={t('partner.create.location')}
        >
          <input
            value={form.location}
            onChange={(e) => onChange('location', e.target.value)}
            placeholder={t('partner.create.locationPlaceholder')}
            className="w-full bg-transparent text-sm font-bold text-foreground outline-none placeholder:text-muted-foreground/40 truncate"
          />
        </EditableMetaBox>

        <EditableMetaBox icon={<Calendar size={18} />} label={t('partner.create.date')}>
          <input
            type="date"
            value={form.date}
            onChange={(e) => onChange('date', e.target.value)}
            className="w-full bg-transparent text-sm font-bold text-foreground outline-none"
          />
        </EditableMetaBox>

        <EditableMetaBox icon={<Target size={18} />} label={t('partner.create.gradeRange')}>
          <div className="flex items-center gap-1 min-w-0">
            <input
              value={form.gradeMin}
              onChange={(e) => onChange('gradeMin', e.target.value)}
              placeholder={t('partner.create.gradeMin')}
              className="w-0 flex-1 min-w-0 bg-transparent text-sm font-bold font-mono text-foreground outline-none placeholder:text-muted-foreground/40"
            />
            <span className="text-muted-foreground text-xs">–</span>
            <input
              value={form.gradeMax}
              onChange={(e) => onChange('gradeMax', e.target.value)}
              placeholder={t('partner.create.gradeMax')}
              className="w-0 flex-1 min-w-0 bg-transparent text-sm font-bold font-mono text-foreground outline-none placeholder:text-muted-foreground/40"
            />
          </div>
        </EditableMetaBox>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-2">
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t('partner.create.groupSize')}
          </span>
          <input
            type="number"
            min={1}
            value={form.groupSize}
            onChange={(e) => onChange('groupSize', e.target.value)}
            placeholder="2"
            className="mt-1 w-full bg-muted/40 rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-primary/40"
          />
        </div>
        <div>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t('partner.create.experience')}
          </span>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {LEVELS.map((lvl) => (
              <Chip
                key={lvl}
                active={form.experience === lvl}
                onClick={() => onChange('experience', form.experience === lvl ? '' : lvl)}
                compact
              >
                {t(`experience.${lvl}`)}
              </Chip>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

function EditableMetaBox({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-3 py-3 min-w-0">
      <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground block">
          {label}
        </span>
        <div className="mt-0.5 min-w-0">{children}</div>
      </div>
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
  compact,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full text-xs font-medium border transition-colors ${compact ? 'px-2 py-1' : 'px-3 py-1.5'}`}
      style={
        active
          ? { background: 'rgba(240,112,48,0.12)', color: '#f07030', borderColor: 'rgba(240,112,48,0.35)' }
          : { borderColor: 'var(--border)', color: 'var(--muted-foreground)' }
      }
    >
      {children}
    </button>
  );
}
