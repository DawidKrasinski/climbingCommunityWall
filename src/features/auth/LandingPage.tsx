import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Mountain, Shield, Users, Map } from 'lucide-react';

export function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const values = [
    { icon: <Shield size={18} />, title: t('auth.value1Title'), body: t('auth.value1Body') },
    { icon: <Users size={18} />, title: t('auth.value2Title'), body: t('auth.value2Body') },
    { icon: <Map size={18} />, title: t('auth.value3Title'), body: t('auth.value3Body') },
  ];

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div
        className="relative px-6 pt-16 pb-10 flex-shrink-0"
        style={{ background: 'linear-gradient(160deg,#161b22 0%,#0d1117 100%)' }}
      >
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              'url(https://images.unsplash.com/photo-1522163182402-834f871fd851?w=800&h=500&fit=crop&auto=format)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div className="relative">
          <div className="flex items-center gap-2 mb-8">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
            >
              <Mountain size={18} className="text-white" />
            </div>
            <span
              className="font-bold text-xl text-foreground"
              style={{ fontFamily: 'Barlow Condensed, sans-serif', letterSpacing: '0.01em' }}
            >
              {t('brand')}
            </span>
          </div>
          <h1
            className="text-3xl font-bold text-foreground leading-tight mb-3"
            style={{ fontFamily: 'Barlow Condensed, sans-serif' }}
          >
            {t('auth.missionTitle')}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
            {t('auth.missionBody')}
          </p>
        </div>
      </div>

      <div className="flex-1 px-6 py-6 space-y-3">
        {values.map((v) => (
          <div key={v.title} className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center flex-shrink-0">
              {v.icon}
            </div>
            <div>
              <div className="font-semibold text-sm">{v.title}</div>
              <div className="text-xs text-muted-foreground leading-relaxed">{v.body}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="px-6 pb-8 pt-2 flex-shrink-0 space-y-2.5">
        <button
          onClick={() => navigate('/signup')}
          className="w-full py-3 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75"
          style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
        >
          {t('auth.getStarted')}
        </button>
        <button
          onClick={() => navigate('/login')}
          className="w-full py-3 rounded-xl font-semibold text-sm text-foreground border border-border bg-card"
        >
          {t('auth.signIn')}
        </button>
      </div>
    </div>
  );
}
