import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthProvider';
import { useChatPopups } from '@/features/messaging/ChatPopupContext';
import { prepareEntityMediaPaths } from '@/lib/prepareEntityMedia';
import { useCreatePartnerRequest } from './queries';
import { partnerRequestSchema } from '@/lib/validation/schemas';
import type { ClimbingType, ExperienceLevel } from '@/lib/supabase/database.types';
import {
  EditablePartnerRequestComposer,
  type PartnerRequestDraft,
} from '@/components/create/EditablePartnerRequestComposer';
import { FormScreen, SubmitButton } from '@/components/layout/FormScreen';

const DRAFT_KEY = 'cwc.draft.partner-request';

const EMPTY: PartnerRequestDraft = {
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

  const [form, setForm] = useState<PartnerRequestDraft>(() => {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<PartnerRequestDraft>) } : EMPTY;
  });

  useEffect(() => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
  }, [form]);

  const set = <K extends keyof PartnerRequestDraft>(key: K, value: PartnerRequestDraft[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const canSubmit = form.title.trim().length >= 2;

  async function submit() {
    if (!userId) return;

    const media_urls = await prepareEntityMediaPaths('partner_request', userId, mediaFiles, [], t);
    if (media_urls === null) return;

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
    <FormScreen
      title={t('partner.create.title')}
      subtitle={t('partner.create.subtitle')}
      footer={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toast.success(t('common.draftSaved'))}
            className="flex items-center gap-1.5 px-4 py-3 rounded-xl text-sm font-semibold border border-border text-muted-foreground"
          >
            <Save size={15} />
            {t('common.saveDraft')}
          </button>
          <div className="flex-1">
            <SubmitButton
              label={t('partner.create.submit')}
              disabled={!canSubmit || create.isPending}
              onClick={() => void submit()}
            />
          </div>
        </div>
      }
    >
      <EditablePartnerRequestComposer
        form={form}
        onChange={set}
        mediaFiles={mediaFiles}
        onMediaFilesChange={setMediaFiles}
      />
    </FormScreen>
  );
}
