import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ArrowLeft, Check, Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/features/auth/AuthProvider';
import { Avatar } from '@/components/shared/Avatar';
import { CreateHint, CreateStepBar } from '@/components/create/CreateFormParts';
import { MediaUploadField } from '@/components/media/MediaUploadField';
import { prepareEntityMediaPaths } from '@/lib/prepareEntityMedia';
import { useLogClimb } from './queries';
import { climbSchema } from '@/lib/validation/schemas';
import { evaluateLogClimb } from '@/lib/rules/climbs';
import type { ClimbingType, Profile } from '@/lib/supabase/database.types';

const TYPES: ClimbingType[] = ['sport', 'boulder', 'trad', 'indoor', 'multipitch'];

interface ActivityDraft {
  id: string;
  grade: string;
  type: ClimbingType | '';
  notes: string;
  label: string;
}

function newActivity(): ActivityDraft {
  return { id: crypto.randomUUID(), grade: '', type: '', notes: '', label: '' };
}

export function LogClimbScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const [searchParams] = useSearchParams();
  const presetWith = searchParams.get('with');
  const log = useLogClimb();

  const [step, setStep] = useState(1);
  const [location, setLocation] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [sessionNotes, setSessionNotes] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [activities, setActivities] = useState<ActivityDraft[]>(() => [newActivity()]);
  const [candidates, setCandidates] = useState<Profile[]>([]);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(presetWith ? [presetWith] : []));

  useEffect(() => {
    if (!userId) return;
    (async () => {
      const { data: myConvs } = await supabase
        .from('conversation_participants')
        .select('conversation_id')
        .eq('user_id', userId);
      const convIds = (myConvs ?? []).map((c) => c.conversation_id);

      const partnerIds = new Set<string>();
      if (convIds.length) {
        const { data: others } = await supabase
          .from('conversation_participants')
          .select('user_id')
          .in('conversation_id', convIds)
          .neq('user_id', userId);
        (others ?? []).forEach((o) => partnerIds.add(o.user_id));
      }
      if (presetWith) partnerIds.add(presetWith);

      if (partnerIds.size) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('*')
          .in('id', Array.from(partnerIds));
        setCandidates((profiles as Profile[]) ?? []);
      }
    })();
  }, [userId, presetWith]);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function updateActivity(id: string, patch: Partial<ActivityDraft>) {
    setActivities((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  }

  function removeActivity(id: string) {
    setActivities((prev) => (prev.length <= 1 ? prev : prev.filter((a) => a.id !== id)));
  }

  async function submit() {
    if (!userId) return;
    const partnerIds = Array.from(selected);

    const ruling = evaluateLogClimb({ loggerId: userId, partnerIds });
    if (!ruling.allowed) {
      toast.error(t('climb.partnersRequired'));
      return;
    }

    const primary = activities[0];
    const parsed = climbSchema.safeParse({
      location_text: location,
      climbing_type: primary.type || undefined,
      grade: primary.grade || undefined,
      date,
      notes: sessionNotes,
      partnerIds,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? 'Invalid input');
      return;
    }

    try {
      const media_urls = await prepareEntityMediaPaths('session', userId, mediaFiles, [], t);
      if (media_urls === null) return;

      await log.mutateAsync({
        logged_by: userId,
        location_text: parsed.data.location_text ?? null,
        climbing_type: parsed.data.climbing_type ?? null,
        grade: parsed.data.grade ?? null,
        date: parsed.data.date,
        notes: parsed.data.notes ?? null,
        partnerIds,
        media_urls,
        activities: activities.map((a) => ({
          climbing_type: a.type || null,
          grade: a.grade || null,
          notes: a.notes || a.label || null,
        })),
      });
      toast.success(t('climb.success'));
      navigate('/profile');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error');
    }
  }

  const stepLabel =
    step === 1 ? t('climb.stepWhere') : step === 2 ? t('climb.stepRoutes') : t('climb.stepPartners');

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border flex-shrink-0">
        <button type="button" onClick={() => (step > 1 ? setStep(step - 1) : navigate(-1))} className="text-muted-foreground p-0.5">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-base truncate" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
            {t('climb.sessionTitle')}
          </h1>
          <p className="text-[11px] text-muted-foreground truncate">{t('climb.sessionSubtitle')}</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="px-4 py-3 lg:px-8 lg:py-6 space-y-4 max-w-lg lg:max-w-2xl mx-auto w-full">
        <CreateStepBar step={step} total={3} label={stepLabel} />

        {step === 1 && (
          <>
            <Labeled label={t('climb.where')}>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={t('climb.wherePlaceholder')}
                className="input"
              />
            </Labeled>
            <Labeled label={t('climb.date')}>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
            </Labeled>
            <Labeled label={t('climb.notes')}>
              <textarea
                value={sessionNotes}
                onChange={(e) => setSessionNotes(e.target.value)}
                rows={2}
                placeholder={t('climb.sessionNotesPlaceholder')}
                className="input resize-none"
              />
            </Labeled>
            <Labeled label={t('media.label')}>
              <MediaUploadField pendingFiles={mediaFiles} onPendingChange={setMediaFiles} />
            </Labeled>
          </>
        )}

        {step === 2 && (
          <>
            <p className="text-xs text-muted-foreground">{t('climb.activitiesHint')}</p>
            <div className="space-y-3">
              {activities.map((a, idx) => (
                <div key={a.id} className="rounded-2xl border border-border p-3 space-y-3 bg-card">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">
                      {t('climb.activityN', { n: idx + 1 })}
                    </span>
                    {activities.length > 1 && (
                      <button type="button" onClick={() => removeActivity(a.id)} className="text-muted-foreground p-1">
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <Labeled label={t('climb.routeLabel')}>
                    <input
                      value={a.label}
                      onChange={(e) => updateActivity(a.id, { label: e.target.value })}
                      placeholder={t('climb.routeLabelPlaceholder')}
                      className="input"
                    />
                  </Labeled>
                  <div className="grid grid-cols-2 gap-3">
                    <Labeled label={t('climb.grade')}>
                      <input
                        value={a.grade}
                        onChange={(e) => updateActivity(a.id, { grade: e.target.value })}
                        placeholder="7a"
                        className="input"
                      />
                    </Labeled>
                    <Labeled label={t('partner.create.type')}>
                      <select
                        value={a.type}
                        onChange={(e) => updateActivity(a.id, { type: e.target.value as ClimbingType | '' })}
                        className="input"
                      >
                        <option value="">—</option>
                        {TYPES.map((tp) => (
                          <option key={tp} value={tp}>
                            {t(`climbingType.${tp}`)}
                          </option>
                        ))}
                      </select>
                    </Labeled>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setActivities((prev) => [...prev, newActivity()])}
              className="w-full py-2.5 rounded-xl border border-dashed border-primary/35 text-primary text-sm font-medium flex items-center justify-center gap-2"
            >
              <Plus size={14} />
              {t('climb.addActivity')}
            </button>
          </>
        )}

        {step === 3 && (
          <>
            <CreateHint>{t('climb.tagConsentHint')}</CreateHint>
            <Labeled label={t('climb.partners')}>
              {candidates.length === 0 ? (
                <p className="text-xs text-muted-foreground">{t('climb.noPartnersYet')}</p>
              ) : (
                <div className="space-y-2">
                  {candidates.map((p) => {
                    const on = selected.has(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggle(p.id)}
                        className="w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors"
                        style={{
                          borderColor: on ? 'rgba(240,112,48,0.4)' : 'var(--border)',
                          background: on ? 'rgba(240,112,48,0.08)' : 'var(--card)',
                        }}
                      >
                        <Avatar name={p.name} color={p.avatar_color} size="sm" />
                        <span className="flex-1 text-sm font-medium">{p.name}</span>
                        <div
                          className="w-5 h-5 rounded-full flex items-center justify-center border"
                          style={{
                            borderColor: on ? '#f07030' : 'var(--border)',
                            background: on ? '#f07030' : 'transparent',
                          }}
                        >
                          {on && <Check size={12} className="text-white" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </Labeled>
          </>
        )}
        </div>
      </div>

      <div className="px-4 lg:px-8 pb-6 pt-2 flex-shrink-0 border-t border-border">
        <div className="max-w-lg lg:max-w-2xl mx-auto">
        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white"
            style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
          >
            {t('common.next')}
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={log.isPending}
            className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75 disabled:opacity-60"
            style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
          >
            {t('climb.submitSession')}
          </button>
        )}
        </div>
      </div>
    </div>
  );
}

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
    </div>
  );
}
