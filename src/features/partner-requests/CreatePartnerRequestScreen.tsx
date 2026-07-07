import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, Eye, Save } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useChatPopups } from '@/features/messaging/ChatPopupContext';
import { MediaUploadField } from '@/components/media/MediaUploadField';
import { prepareEntityMediaPaths } from '@/lib/prepareEntityMedia';
import { useCreatePartnerRequest } from './queries';
import { TypeBadge } from '@/components/shared/TypeBadge';
import { partnerRequestSchema } from '@/lib/validation/schemas';
import type { ClimbingType, ExperienceLevel } from '@/lib/supabase/database.types';

const DRAFT_KEY = 'cwc.draft.partner-request';
const TYPES: ClimbingType[] = ['sport', 'boulder', 'trad', 'indoor', 'multipitch'];
const LEVELS: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced', 'expert'];

interface DraftState {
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

const EMPTY: DraftState = {
  title: '',
  location: '',
  type: '',
  gradeMin: '',
  gradeMax: '',
  date: '',
  experience: '',
  groupSize: '',
  hasGear: false,
  notes: '',
};

export function CreatePartnerRequestScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { openConversation } = useChatPopups();
  const create = useCreatePartnerRequest();
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);

  const [form, setForm] = useState<DraftState>(() => {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<DraftState>) } : EMPTY;
  });
  const [preview, setPreview] = useState(false);

  // Autosave draft.
  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form]);

  const set = <K extends keyof DraftState>(key: K, value: DraftState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const canSubmit = form.title.trim().length >= 2;

  async function submit() {
    if (!userId) return;

    const media_urls = await prepareEntityMediaPaths('partner_request', userId, mediaFiles, [], t);
    if (media_urls === null) return;

    // Validate & normalize through the shared schema before hitting the API.
    const parsed = partnerRequestSchema.safeParse({
      title: form.title,
      location_text: form.location,
      climbing_type: form.type || undefined,
      grade_min: form.gradeMin || undefined,
      grade_max: form.gradeMax || undefined,
      experience_level: form.experience || undefined,
      date: form.date || null,
      has_gear: form.hasGear,
      group_size: form.groupSize ? Number(form.groupSize) : null,
      notes: form.notes,
      media_urls,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Invalid input');
      return;
    }

    try {
      const result = await create.mutateAsync({ author_id: userId, ...parsed.data });
      localStorage.removeItem(DRAFT_KEY);
      toast.success(t('partner.create.success'));
      if (result.group_conversation_id) {
        openConversation(result.group_conversation_id);
      }
      navigate('/feed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  }

  return (
    <div className="flex flex-col h-full">
      <Header
        title={t('partner.create.title')}
        onBack={() => navigate(-1)}
        right={
          <button
            onClick={() => setPreview((p) => !p)}
            className="flex items-center gap-1.5 text-xs text-primary font-semibold"
          >
            <Eye size={14} />
            {preview ? t('common.edit') : t('common.preview')}
          </button>
        }
      />

      {preview ? (
        <PreviewBody form={form} />
      ) : (
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          <p className="text-xs text-muted-foreground">{t('partner.create.subtitle')}</p>

          <FormField label={t('partner.create.fieldTitle')} required>
            <input
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder={t('partner.create.titlePlaceholder')}
              className="input"
            />
          </FormField>

          <FormField label={t('partner.create.location')} optional>
            <input
              value={form.location}
              onChange={(e) => set('location', e.target.value)}
              placeholder={t('partner.create.locationPlaceholder')}
              className="input"
            />
          </FormField>

          <FormField label={t('partner.create.type')} optional>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((tp) => (
                <Chip key={tp} active={form.type === tp} onClick={() => set('type', form.type === tp ? '' : tp)}>
                  {t(`climbingType.${tp}`)}
                </Chip>
              ))}
            </div>
          </FormField>

          <FormField label={t('partner.create.gradeRange')} optional>
            <div className="flex items-center gap-2">
              <input
                value={form.gradeMin}
                onChange={(e) => set('gradeMin', e.target.value)}
                placeholder={t('partner.create.gradeMin')}
                className="input"
              />
              <span className="text-muted-foreground">–</span>
              <input
                value={form.gradeMax}
                onChange={(e) => set('gradeMax', e.target.value)}
                placeholder={t('partner.create.gradeMax')}
                className="input"
              />
            </div>
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label={t('partner.create.date')} optional>
              <input
                type="date"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
                className="input"
              />
            </FormField>
            <FormField label={t('partner.create.groupSize')} optional>
              <input
                type="number"
                min={1}
                value={form.groupSize}
                onChange={(e) => set('groupSize', e.target.value)}
                className="input"
              />
            </FormField>
          </div>

          <FormField label={t('partner.create.experience')} optional>
            <div className="flex flex-wrap gap-2">
              {LEVELS.map((lvl) => (
                <Chip
                  key={lvl}
                  active={form.experience === lvl}
                  onClick={() => set('experience', form.experience === lvl ? '' : lvl)}
                >
                  {t(`experience.${lvl}`)}
                </Chip>
              ))}
            </div>
          </FormField>

          <label className="flex items-center gap-3 py-1 cursor-pointer">
            <input
              type="checkbox"
              checked={form.hasGear}
              onChange={(e) => set('hasGear', e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <span className="text-sm">{t('partner.create.hasGear')}</span>
          </label>

          <FormField label={t('partner.create.notes')} optional>
            <textarea
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder={t('partner.create.notesPlaceholder')}
              rows={3}
              className="input resize-none"
            />
          </FormField>

          <FormField label={t('media.label')} optional>
            <MediaUploadField pendingFiles={mediaFiles} onPendingChange={setMediaFiles} />
          </FormField>
        </div>
      )}

      <div className="px-4 pb-6 pt-2 flex-shrink-0 border-t border-border flex items-center gap-2">
        <button
          onClick={() => toast.success(t('common.draftSaved'))}
          className="flex items-center gap-1.5 px-4 py-3 rounded-xl text-sm font-semibold border border-border text-muted-foreground"
        >
          <Save size={15} />
          {t('common.saveDraft')}
        </button>
        <button
          onClick={submit}
          disabled={!canSubmit || create.isPending}
          className="flex-1 py-3 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75 disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
        >
          {t('partner.create.submit')}
        </button>
      </div>
    </div>
  );
}

function PreviewBody({ form }: { form: DraftState }) {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const grades = [form.gradeMin, form.gradeMax].filter(Boolean).join('–');
  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
      <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
        {t('partner.create.previewTitle')}
      </span>
      <div className="rounded-2xl border border-border bg-card p-4 space-y-3 shadow-sm">
        <div className="text-sm font-semibold">{form.title || '—'}</div>
        <div className="text-xs text-muted-foreground">{profile?.name} · {profile?.location}</div>
        {form.location && <div className="text-xs text-muted-foreground">{form.location}</div>}
        <div className="flex items-center gap-2 flex-wrap">
          {form.type && <TypeBadge type={form.type} />}
          {grades && <span className="font-mono text-xs font-bold text-foreground">{grades}</span>}
          {form.hasGear && (
            <span className="text-[11px] px-2 py-0.5 rounded border border-border bg-muted text-muted-foreground">
              {t('partner.gear')}
            </span>
          )}
        </div>
        {form.notes && <p className="text-xs text-muted-foreground">{form.notes}</p>}
      </div>
    </div>
  );
}

function Header({
  title,
  onBack,
  right,
}: {
  title: string;
  onBack: () => void;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
      <button onClick={onBack} className="text-muted-foreground p-0.5">
        <ArrowLeft size={20} />
      </button>
      <h1 className="flex-1 font-bold text-base" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
        {title}
      </h1>
      {right}
    </div>
  );
}

function FormField({
  label,
  required,
  optional,
  children,
}: {
  label: string;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-1.5">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {required && <span className="text-[10px] text-primary">{t('common.required')}</span>}
        {optional && <span className="text-[10px] text-muted-foreground/60">{t('common.optional')}</span>}
      </div>
      {children}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1.5 rounded-full text-xs font-medium border transition-colors"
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
