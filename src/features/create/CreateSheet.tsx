import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import {
  Users,
  TrendingUp,
  Mountain,
  MapPin,
  Check,
  Activity,
  Award,
  Calendar,
  X,
  ChevronRight,
  ArrowRight,
} from 'lucide-react';

interface CreateOption {
  key: string;
  to: string;
  icon: React.ReactNode;
  color: string;
  highlight?: boolean;
}

export function CreateSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  function go(to: string) {
    onClose();
    navigate(to);
  }

  const session: CreateOption = {
    key: 'session',
    to: '/sessions/new',
    icon: <Check size={20} />,
    color: '#a855f7',
    highlight: true,
  };

  const partner: CreateOption = {
    key: 'partnerRequest',
    to: '/requests/new',
    icon: <Users size={20} />,
    color: '#f07030',
  };

  const post: CreateOption = {
    key: 'post',
    to: '/posts/new',
    icon: <TrendingUp size={20} />,
    color: '#8b949e',
  };

  const rock: CreateOption = {
    key: 'rock',
    to: '/rocks/new',
    icon: <Mountain size={20} />,
    color: '#3b82f6',
  };

  const route: CreateOption = {
    key: 'route',
    to: '/routes/new',
    icon: <MapPin size={20} />,
    color: '#22c55e',
  };

  const training: CreateOption = {
    key: 'training',
    to: '/training/new',
    icon: <Activity size={20} />,
    color: '#f59e0b',
  };

  const credential: CreateOption = {
    key: 'credential',
    to: '/credentials/new',
    icon: <Award size={20} />,
    color: '#ec4899',
  };

  const event: CreateOption = {
    key: 'event',
    to: '/events/new',
    icon: <Calendar size={20} />,
    color: '#06b6d4',
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end lg:justify-center lg:items-center">
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card rounded-t-3xl lg:rounded-3xl px-4 pt-4 pb-8 border-t lg:border border-border shadow-2xl max-w-md w-full mx-auto max-h-[92dvh] overflow-y-auto">
        <div className="flex items-start justify-between mb-1">
          <div>
            <h2 className="font-bold text-lg" style={{ fontFamily: 'Barlow Condensed, sans-serif' }}>
              {t('create.title')}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-[280px]">{t('create.subtitle')}</p>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0">
            <X size={15} className="text-muted-foreground" />
          </button>
        </div>

        <div className="space-y-5 mt-4">
          {/* Real-world session — primary */}
          <section>
            <SectionLabel>{t('create.sections.realWorld')}</SectionLabel>
            <div className="mt-2 space-y-2">
              <OptionCard opt={session} onPick={go} t={t} />
              <OptionCard opt={partner} onPick={go} t={t} compact />
            </div>
          </section>

          {/* Atlas: Rock → Route */}
          <section>
            <SectionLabel>{t('create.sections.atlas')}</SectionLabel>
            <p className="text-[11px] text-muted-foreground mt-1 mb-2">{t('create.atlasFlowHint')}</p>
            <div className="flex items-stretch gap-1.5">
              <AtlasStep opt={rock} step={1} onPick={go} t={t} />
              <div className="flex items-center text-muted-foreground/50 px-0.5">
                <ArrowRight size={14} />
              </div>
              <AtlasStep opt={route} step={2} onPick={go} t={t} />
            </div>
          </section>

          {/* Story — posts don't affect trust */}
          <section>
            <SectionLabel>{t('create.sections.story')}</SectionLabel>
            <div className="mt-2">
              <OptionCard opt={post} onPick={go} t={t} hint={t('create.postTrustHint')} />
            </div>
          </section>

          {/* Community events */}
          <section>
            <SectionLabel>{t('create.sections.community')}</SectionLabel>
            <div className="mt-2">
              <OptionCard opt={event} onPick={go} t={t} compact />
            </div>
          </section>

          {/* Profile / training log */}
          <section>
            <SectionLabel>{t('create.sections.profile')}</SectionLabel>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <OptionCard opt={training} onPick={go} t={t} compact grid />
              <OptionCard opt={credential} onPick={go} t={t} compact grid />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">{children}</div>
  );
}

function OptionCard({
  opt,
  onPick,
  t,
  compact,
  grid,
  hint,
}: {
  opt: CreateOption;
  onPick: (to: string) => void;
  t: (k: string) => string;
  compact?: boolean;
  grid?: boolean;
  hint?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(opt.to)}
      className={`w-full flex items-center gap-3 rounded-2xl border text-left transition-opacity active:opacity-70 ${
        compact ? 'p-3' : 'p-3.5'
      } ${grid ? 'flex-col items-start gap-2' : ''}`}
      style={
        opt.highlight
          ? { background: 'rgba(168,85,247,0.1)', borderColor: 'rgba(168,85,247,0.35)' }
          : { background: 'var(--background)', borderColor: 'var(--border)' }
      }
    >
      <div
        className={`rounded-xl flex items-center justify-center flex-shrink-0 ${grid ? 'w-9 h-9' : 'w-10 h-10'}`}
        style={{ background: `${opt.color}22`, color: opt.color }}
      >
        {opt.icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-sm" style={{ color: opt.highlight ? '#a855f7' : 'var(--foreground)' }}>
          {t(`create.${opt.key}`)}
        </div>
        <div className="text-[11px] text-muted-foreground leading-snug">{t(`create.${opt.key}Desc`)}</div>
        {hint && <div className="text-[10px] text-muted-foreground/80 mt-1">{hint}</div>}
      </div>
      {!grid && <ChevronRight size={16} className="text-muted-foreground flex-shrink-0" />}
    </button>
  );
}

function AtlasStep({
  opt,
  step,
  onPick,
  t,
}: {
  opt: CreateOption;
  step: number;
  onPick: (to: string) => void;
  t: (k: string) => string;
}) {
  return (
    <button
      type="button"
      onClick={() => onPick(opt.to)}
      className="flex-1 flex flex-col gap-2 p-3 rounded-2xl border text-left active:opacity-70 transition-opacity"
      style={{ background: 'var(--background)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-center justify-between">
        <span
          className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
          style={{ background: `${opt.color}22`, color: opt.color }}
        >
          {step}/2
        </span>
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${opt.color}22`, color: opt.color }}
        >
          {opt.icon}
        </div>
      </div>
      <div>
        <div className="font-semibold text-sm">{t(`create.${opt.key}`)}</div>
        <div className="text-[10px] text-muted-foreground mt-0.5">{t(`create.${opt.key}Desc`)}</div>
      </div>
    </button>
  );
}
