import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Users, TrendingUp, Check, Award, Calendar, X, ChevronRight } from 'lucide-react';

interface CreateOption {
  key: string;
  to: string;
  icon: React.ReactNode;
  color: string;
  hero?: boolean;
  unavailable?: boolean;
}

export function CreateSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  function go(to: string) {
    onClose();
    navigate(to);
  }

  const hero: CreateOption = {
    key: 'partnerRequest',
    to: '/requests/new',
    icon: <Users size={26} />,
    color: '#f07030',
    hero: true,
  };

  const grid: CreateOption[] = [
    {
      key: 'session',
      to: '/sessions/new',
      icon: <Check size={20} />,
      color: '#a855f7',
    },
    {
      key: 'post',
      to: '/posts/new',
      icon: <TrendingUp size={20} />,
      color: '#8b949e',
    },
    {
      key: 'event',
      to: '/events/new',
      icon: <Calendar size={20} />,
      color: '#06b6d4',
      unavailable: true,
    },
    {
      key: 'credential',
      to: '/credentials/new',
      icon: <Award size={20} />,
      color: '#ec4899',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end lg:justify-center lg:items-center">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-t-3xl lg:rounded-3xl px-4 pt-4 pb-8 border-t lg:border border-border shadow-2xl max-w-md lg:max-w-xl w-full mx-auto max-h-[92dvh] overflow-y-auto">
        <div className="flex items-start justify-between mb-1">
          <div>
            <h2 className="font-bold text-lg" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
              {t('create.title')}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-sm">{t('create.subtitle')}</p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0"
          >
            <X size={15} className="text-muted-foreground" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          <HeroCard opt={hero} onPick={go} t={t} />

          <div className="grid grid-cols-2 gap-2">
            {grid.map((opt) => (
              <OptionCard key={opt.key} opt={opt} onPick={go} t={t} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function HeroCard({
  opt,
  onPick,
  t,
}: {
  opt: CreateOption;
  onPick: (to: string) => void;
  t: (k: string) => string;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(opt.to)}
      className="w-full flex items-center gap-4 p-4 rounded-2xl text-left active:opacity-90 transition-opacity"
      style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
    >
      <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center flex-shrink-0 text-white">
        {opt.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-lg font-bold text-white leading-tight">{t(`create.${opt.key}`)}</div>
        <div className="text-sm text-white/85 mt-0.5">{t(`create.${opt.key}Desc`)}</div>
      </div>
      <ChevronRight size={22} className="text-white/80 flex-shrink-0" />
    </button>
  );
}

function OptionCard({
  opt,
  onPick,
  t,
}: {
  opt: CreateOption;
  onPick: (to: string) => void;
  t: (k: string) => string;
}) {
  const unavailable = !!opt.unavailable;

  return (
    <button
      type="button"
      disabled={unavailable}
      onClick={() => !unavailable && onPick(opt.to)}
      className={`flex flex-col items-start gap-2 p-3 rounded-2xl border text-left min-h-[100px] lg:min-h-[108px] bg-background ${
        unavailable ? 'opacity-60 cursor-not-allowed' : 'active:opacity-70 transition-opacity hover:border-primary/20'
      }`}
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="flex items-start justify-between w-full gap-2">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: `${opt.color}22`, color: opt.color }}
        >
          {opt.icon}
        </div>
        {unavailable && (
          <span className="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground leading-tight text-right max-w-[72px]">
            {t('create.unavailable')}
          </span>
        )}
      </div>
      <div className="min-w-0 w-full">
        <div className="font-semibold text-sm leading-tight">{t(`create.${opt.key}`)}</div>
        <div className="text-[11px] text-muted-foreground leading-snug mt-0.5">
          {unavailable ? t('create.unavailableDesc') : t(`create.${opt.key}Desc`)}
        </div>
      </div>
    </button>
  );
}
