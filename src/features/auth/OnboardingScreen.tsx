import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from './AuthProvider';
import type { ExperienceLevel } from '@/lib/supabase/database.types';

const LEVELS: ExperienceLevel[] = ['beginner', 'intermediate', 'advanced', 'expert'];

export function OnboardingScreen() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { userId, refreshProfile } = useAuth();

  const [location, setLocation] = useState('');
  const [experience, setExperience] = useState<ExperienceLevel | ''>('');
  const [sport, setSport] = useState('');
  const [boulder, setBoulder] = useState('');
  const [trad, setTrad] = useState('');
  const [bio, setBio] = useState('');
  const [busy, setBusy] = useState(false);

  async function finish() {
    if (!userId) return;
    setBusy(true);
    const grades: Record<string, string> = {};
    if (sport) grades.sport = sport;
    if (boulder) grades.boulder = boulder;
    if (trad) grades.trad = trad;

    const { error } = await supabase
      .from('profiles')
      .update({
        location: location || null,
        experience_level: experience || null,
        grades,
        bio: bio || null,
        onboarded: true,
      })
      .eq('id', userId);

    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    await refreshProfile();
    navigate('/feed');
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 pt-10 pb-4 flex-shrink-0">
        <h1 className="text-2xl font-bold" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
          {t('onboarding.title')}
        </h1>
        <p className="text-sm text-muted-foreground mt-1">{t('onboarding.subtitle')}</p>
      </div>

      <div className="flex-1 overflow-y-auto px-6 space-y-4 pb-4">
        <Labeled label={t('onboarding.location')}>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={t('onboarding.locationPlaceholder')}
            className="input"
          />
        </Labeled>

        <Labeled label={t('onboarding.experience')}>
          <div className="flex flex-wrap gap-2">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                onClick={() => setExperience(lvl)}
                className="px-3 py-1.5 rounded-full text-xs font-medium border transition-colors"
                style={
                  experience === lvl
                    ? { background: 'rgba(240,112,48,0.12)', color: '#f07030', borderColor: 'rgba(240,112,48,0.35)' }
                    : { borderColor: 'var(--border)', color: 'var(--muted-foreground)' }
                }
              >
                {t(`experience.${lvl}`)}
              </button>
            ))}
          </div>
        </Labeled>

        <Labeled label={t('onboarding.grades')}>
          <div className="grid grid-cols-3 gap-2">
            <GradeInput label={t('onboarding.sport')} value={sport} onChange={setSport} placeholder="7a" />
            <GradeInput label={t('onboarding.boulder')} value={boulder} onChange={setBoulder} placeholder="V6" />
            <GradeInput label={t('onboarding.trad')} value={trad} onChange={setTrad} placeholder="6b" />
          </div>
        </Labeled>

        <Labeled label={t('onboarding.bio')}>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder={t('onboarding.bioPlaceholder')}
            rows={3}
            className="input resize-none"
          />
        </Labeled>
      </div>

      <div className="px-6 pb-8 pt-2 flex-shrink-0">
        <button
          onClick={finish}
          disabled={busy}
          className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75 disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
        >
          {t('onboarding.finish')}
        </button>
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

function GradeInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1 bg-card border border-border rounded-xl py-2">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full text-center bg-transparent font-mono font-bold text-primary text-sm outline-none placeholder:text-muted-foreground/50"
      />
      <span className="text-[10px] text-muted-foreground">{label}</span>
    </div>
  );
}
