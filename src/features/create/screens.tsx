import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/features/auth/AuthProvider';
import { useAreas } from '@/features/atlas/queries';
import { useRocks } from '@/features/atlas/rocksQueries';
import { RouteDrawingEditor } from '@/components/atlas/RouteDrawingEditor';
import { MapPinPicker } from '@/components/atlas/MapPinPicker';
import { CreateHint, CreateStepBar } from '@/components/create/CreateFormParts';
import { buildSmoothCurvePath } from '@/lib/routeDrawing';
import type { RoutePoint } from '@/lib/routeDrawing';
import { MediaUploadField } from '@/components/media/MediaUploadField';
import { prepareEntityMediaPaths } from '@/lib/prepareEntityMedia';
import { uploadMediaFile, validateMediaFile } from '@/lib/media';
import { FormScreen, Field, SubmitButton, Chips } from '@/components/layout/FormScreen';
import {
  postSchema,
  routeSchema,
  rockSchema,
  trainingSchema,
  eventSchema,
  certificationSchema,
  CLIMBING_TYPES,
} from '@/lib/validation/schemas';

function useSubmit() {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const { t } = useTranslation();
  return {
    busy,
    run: async (
      parse: () =>
        Promise<{ ok: true; insert: () => Promise<void> } | { ok: false; msg: string }>,
    ) => {
      const r = await parse();
      if (!r.ok) {
        toast.error(r.msg);
        return;
      }
      setBusy(true);
      try {
        await r.insert();
        toast.success(t('common.publish'));
        navigate('/feed');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Error');
      } finally {
        setBusy(false);
      }
    },
  };
}

function firstError(issues: { message: string }[]): string {
  return issues[0]?.message ?? 'Invalid input';
}

// ── Post ────────────────────────────────────────────────────────────────────
export function CreatePostScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { busy, run } = useSubmit();
  const [content, setContent] = useState('');
  const [location, setLocation] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);

  return (
    <FormScreen
      title={t('create.post')}
      subtitle={t('create.postDesc')}
      footer={
        <SubmitButton
          label={t('common.publish')}
          disabled={busy || content.trim().length === 0}
          onClick={() =>
            run(async () => {
              const media_urls = await prepareEntityMediaPaths('post', userId!, mediaFiles, [], t);
              if (media_urls === null) return { ok: false as const, msg: t('media.error.uploadFailed') };
              const p = postSchema.safeParse({ content, location_text: location, media_urls });
              if (!p.success) return { ok: false as const, msg: firstError(p.error.issues) };
              return {
                ok: true as const,
                insert: async () => {
                  const { error } = await supabase.from('posts').insert({ author_id: userId!, ...p.data });
                  if (error) throw error;
                },
              };
            })
          }
        />
      }
    >
      <CreateHint>{t('create.postTrustHint')}</CreateHint>
      <Field label={t('create.postBody')}>
        <textarea value={content} onChange={(e) => setContent(e.target.value)} rows={4} className="input resize-none" placeholder={t('create.postBodyPlaceholder')} />
      </Field>
      <Field label={t('partner.create.location')}>
        <input value={location} onChange={(e) => setLocation(e.target.value)} className="input" placeholder={t('create.postLocationPlaceholder')} />
      </Field>
      <Field label={t('media.label')}>
        <MediaUploadField pendingFiles={mediaFiles} onPendingChange={setMediaFiles} />
      </Field>
    </FormScreen>
  );
}

// ── Rock / Area parent picker ────────────────────────────────────────────────
function AreaPicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data: areas } = useAreas();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="input">
      <option value="">—</option>
      {(areas ?? []).map((a) => (
        <option key={a.id} value={a.id}>
          {a.name}
        </option>
      ))}
    </select>
  );
}

// ── Rock ──────────────────────────────────────────────────────────────────--
export function CreateRockScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { busy, run } = useSubmit();
  const [name, setName] = useState('');
  const [areaId, setAreaId] = useState('');
  const [description, setDescription] = useState('');
  const [lat, setLat] = useState<number | null>(null);
  const [lng, setLng] = useState<number | null>(null);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);

  return (
    <FormScreen
      title={t('create.rock')}
      subtitle={t('create.rockDesc')}
      footer={
        <SubmitButton
          label={t('common.publish')}
          disabled={busy || lat == null || lng == null}
          onClick={() =>
            run(async () => {
              const image_urls = await prepareEntityMediaPaths('rock', userId!, mediaFiles, [], t);
              if (image_urls === null) return { ok: false as const, msg: t('media.error.uploadFailed') };
              const p = rockSchema.safeParse({
                name,
                area_id: areaId,
                description,
                latitude: lat!,
                longitude: lng!,
                image_urls,
              });
              if (!p.success) return { ok: false as const, msg: firstError(p.error.issues) };
              return {
                ok: true as const,
                insert: async () => {
                  const { error } = await supabase.from('rocks').insert({ created_by: userId!, ...p.data });
                  if (error) throw error;
                },
              };
            })
          }
        />
      }
    >
      <CreateStepBar step={1} total={2} label={t('create.rockStepLocation')} />
      <CreateHint>{t('create.rockPinHint')}</CreateHint>
      <Field label={t('map.title')}>
        <AreaPicker value={areaId} onChange={setAreaId} />
      </Field>
      <Field label={t('create.rock')}>
        <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder={t('create.rockNamePlaceholder')} />
      </Field>
      <Field label={t('create.rockPin')}>
        <MapPinPicker lat={lat} lng={lng} onChange={(la, ln) => { setLat(la); setLng(ln); }} />
        {lat != null && lng != null && (
          <p className="text-[11px] text-muted-foreground mt-1.5 font-mono">
            {lat.toFixed(5)}, {lng.toFixed(5)}
          </p>
        )}
      </Field>
      <Field label={t('climb.notes')}>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="input resize-none" />
      </Field>
      <Field label={t('media.label')}>
        <MediaUploadField pendingFiles={mediaFiles} onPendingChange={setMediaFiles} />
      </Field>
    </FormScreen>
  );
}

function RockPicker({ areaId, value, onChange }: { areaId: string; value: string; onChange: (id: string) => void }) {
  const { t } = useTranslation();
  const { data: rocks } = useRocks(areaId || undefined);
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="input" disabled={!areaId}>
      <option value="">{t('create.selectRock')}</option>
      {(rocks ?? []).map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
    </select>
  );
}

// ── Route ─────────────────────────────────────────────────────────────────--
export function CreateRouteScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { busy, run } = useSubmit();
  const [searchParams] = useSearchParams();
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [areaId, setAreaId] = useState(searchParams.get('areaId') ?? '');
  const [rockId, setRockId] = useState(searchParams.get('rockId') ?? '');
  const [grade, setGrade] = useState('');
  const [length, setLength] = useState('');
  const [type, setType] = useState<(typeof CLIMBING_TYPES)[number] | ''>('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [points, setPoints] = useState<RoutePoint[]>([]);

  const photoPreview = photoFile ? URL.createObjectURL(photoFile) : '';

  const stepLabels = [t('create.routeStepRock'), t('create.routeStepDetails'), t('create.routeStepDraw')];

  function onPhotoFile(file: File | null) {
    if (!file) {
      setPhotoFile(null);
      return;
    }
    const v = validateMediaFile(file, { allowVideo: false });
    if (!v.ok) {
      toast.error(t(`media.error.${v.error === 'too_large' ? 'tooLarge' : v.error === 'unsupported_type' ? 'unsupported' : 'empty'}`));
      return;
    }
    setPhotoFile(file);
  }

  const footer =
    step < 3 ? (
      <SubmitButton
        label={t('common.next')}
        disabled={(step === 1 && !rockId) || (step === 2 && name.trim().length < 2)}
        onClick={() => setStep(step + 1)}
      />
    ) : (
      <SubmitButton
        label={t('common.publish')}
        disabled={busy || !rockId || !photoFile}
        onClick={() =>
          run(async () => {
            if (!photoFile || !userId) return { ok: false as const, msg: t('media.error.empty') };
            const uploaded = await uploadMediaFile('route', userId, photoFile);
            if ('error' in uploaded) return { ok: false as const, msg: t('media.error.uploadFailed') };
            const photoPath = uploaded.path;
            const p = routeSchema.safeParse({
              name,
              area_id: areaId,
              rock_id: rockId,
              grade: grade || undefined,
              length_m: length ? Number(length) : null,
              route_type: type || undefined,
              photo_url: photoPath,
            });
            if (!p.success) return { ok: false as const, msg: firstError(p.error.issues) };
            return {
              ok: true as const,
              insert: async () => {
                const curve = buildSmoothCurvePath(points, 400, 533);
                const { data: route, error } = await supabase
                  .from('routes')
                  .insert({ created_by: userId!, ...p.data, verification: 'unverified' })
                  .select('id')
                  .single();
                if (error) throw error;
                const { data: ver, error: vErr } = await supabase
                  .from('route_versions')
                  .insert({
                    route_id: route.id,
                    version_number: 1,
                    status: 'pending',
                    created_by: userId!,
                    photo_url: photoPath,
                    points,
                    curve_path: curve,
                  })
                  .select('id')
                  .single();
                if (vErr) throw vErr;
                await supabase.from('routes').update({ current_version_id: ver.id }).eq('id', route.id);
              },
            };
          })
        }
      />
    );

  return (
    <FormScreen title={t('create.route')} subtitle={t('create.routeDesc')} footer={footer}>
      <CreateStepBar step={step} total={3} label={stepLabels[step - 1]!} />

      {step === 1 && (
        <>
          <CreateHint>{t('create.routeRequiresRock')}</CreateHint>
          <Field label={t('map.title')}>
            <AreaPicker value={areaId} onChange={(id) => { setAreaId(id); setRockId(''); }} />
          </Field>
          <Field label={t('create.rock')}>
            <RockPicker areaId={areaId} value={rockId} onChange={setRockId} />
          </Field>
          {!rockId && (
            <button
              type="button"
              onClick={() => navigate('/rocks/new')}
              className="text-xs font-semibold text-primary underline-offset-2 hover:underline"
            >
              {t('create.rockFirst')}
            </button>
          )}
        </>
      )}

      {step === 2 && (
        <>
          <Field label={t('create.route')}>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input" />
          </Field>
          <Field label={t('climb.grade')}>
            <input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="7a" className="input" />
          </Field>
          <Field label={t('map.routes')}>
            <input type="number" value={length} onChange={(e) => setLength(e.target.value)} placeholder="m" className="input" />
          </Field>
          <Field label={t('partner.create.type')}>
            <Chips options={CLIMBING_TYPES} value={type} onChange={setType} render={(v) => t(`climbingType.${v}`)} />
          </Field>
        </>
      )}

      {step === 3 && (
        <>
          <Field label={t('create.routePhoto')}>
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => onPhotoFile(e.target.files?.[0] ?? null)} className="input" />
          </Field>
          {photoPreview && <RouteDrawingEditor photoUrl={photoPreview} points={points} onChange={setPoints} />}
          {!photoFile && <CreateHint>{t('create.routePhotoHint')}</CreateHint>}
        </>
      )}
    </FormScreen>
  );
}

// ── Training ────────────────────────────────────────────────────────────────
const TRAINING_CATEGORIES = ['strength', 'endurance', 'mobility', 'technique', 'hangboard', 'campus'] as const;
export function CreateTrainingScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { busy, run } = useSubmit();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<(typeof TRAINING_CATEGORIES)[number] | ''>('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);

  return (
    <FormScreen
      title={t('create.training')}
      footer={
        <SubmitButton
          label={t('common.publish')}
          disabled={busy}
          onClick={() =>
            run(async () => {
              const media_urls = await prepareEntityMediaPaths('training', userId!, mediaFiles, [], t);
              if (media_urls === null) return { ok: false as const, msg: t('media.error.uploadFailed') };
              const p = trainingSchema.safeParse({ title, category: category || undefined, date, description: notes, media_urls });
              if (!p.success) return { ok: false as const, msg: firstError(p.error.issues) };
              return {
                ok: true as const,
                insert: async () => {
                  const { error } = await supabase.from('training_sessions').insert({ user_id: userId!, ...p.data });
                  if (error) throw error;
                },
              };
            })
          }
        />
      }
    >
      <Field label={t('create.training')}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" />
      </Field>
      <Field label={t('create.trainingDesc')}>
        <Chips options={TRAINING_CATEGORIES} value={category} onChange={setCategory} render={(v) => v} />
      </Field>
      <Field label={t('climb.date')}>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
      </Field>
      <Field label={t('climb.notes')}>
        <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="input resize-none" />
      </Field>
      <Field label={t('media.label')}>
        <MediaUploadField pendingFiles={mediaFiles} onPendingChange={setMediaFiles} />
      </Field>
    </FormScreen>
  );
}

// ── Event ─────────────────────────────────────────────────────────────────--
const EVENT_KINDS = ['trip', 'indoor', 'competition', 'meetup', 'workshop'] as const;
export function CreateEventScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { busy, run } = useSubmit();
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<(typeof EVENT_KINDS)[number] | ''>('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState('');
  const [description, setDescription] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);

  return (
    <FormScreen
      title={t('create.event')}
      footer={
        <SubmitButton
          label={t('common.publish')}
          disabled={busy}
          onClick={() =>
            run(async () => {
              const media_urls = await prepareEntityMediaPaths('event', userId!, mediaFiles, [], t);
              if (media_urls === null) return { ok: false as const, msg: t('media.error.uploadFailed') };
              const p = eventSchema.safeParse({
                title,
                kind: kind || undefined,
                location_text: location,
                date,
                description,
                media_urls,
              });
              if (!p.success) return { ok: false as const, msg: firstError(p.error.issues) };
              return {
                ok: true as const,
                insert: async () => {
                  const { error } = await supabase.from('events').insert({ organizer_id: userId!, ...p.data });
                  if (error) throw error;
                },
              };
            })
          }
        />
      }
    >
      <Field label={t('create.event')}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" />
      </Field>
      <Field label={t('create.eventDesc')}>
        <Chips options={EVENT_KINDS} value={kind} onChange={setKind} render={(v) => v} />
      </Field>
      <Field label={t('partner.create.location')}>
        <input value={location} onChange={(e) => setLocation(e.target.value)} className="input" />
      </Field>
      <Field label={t('climb.date')}>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
      </Field>
      <Field label={t('create.postDesc')}>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="input resize-none" />
      </Field>
      <Field label={t('media.label')}>
        <MediaUploadField pendingFiles={mediaFiles} onPendingChange={setMediaFiles} />
      </Field>
    </FormScreen>
  );
}

// ── Certification ─────────────────────────────────────────────────────────--
export function CreateCertificationScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const { busy, run } = useSubmit();
  const [title, setTitle] = useState('');
  const [issuer, setIssuer] = useState('');
  const [issuedOn, setIssuedOn] = useState('');
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);

  return (
    <FormScreen
      title={t('create.credential')}
      subtitle={t('create.credentialDesc')}
      footer={
        <SubmitButton
          label={t('common.publish')}
          disabled={busy}
          onClick={() =>
            run(async () => {
              const media_urls = await prepareEntityMediaPaths('credential', userId!, mediaFiles, [], t);
              if (media_urls === null) return { ok: false as const, msg: t('media.error.uploadFailed') };
              const p = certificationSchema.safeParse({ title, issuer, issued_on: issuedOn || null, media_urls });
              if (!p.success) return { ok: false as const, msg: firstError(p.error.issues) };
              return {
                ok: true as const,
                insert: async () => {
                  const { error } = await supabase.from('credentials').insert({ user_id: userId!, ...p.data });
                  if (error) throw error;
                },
              };
            })
          }
        />
      }
    >
      <Field label={t('create.certification')}>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className="input" />
      </Field>
      <Field label={t('create.certificationDesc')}>
        <input value={issuer} onChange={(e) => setIssuer(e.target.value)} className="input" />
      </Field>
      <Field label={t('climb.date')}>
        <input type="date" value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} className="input" />
      </Field>
      <Field label={t('media.label')}>
        <MediaUploadField pendingFiles={mediaFiles} onPendingChange={setMediaFiles} allowVideo={false} />
      </Field>
    </FormScreen>
  );
}
