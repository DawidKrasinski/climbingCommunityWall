import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TrendingUp, MapPin, Plus, Bell, User, Mountain } from 'lucide-react';
import { CountBadge } from '@/components/shared/CountBadge';
import { useUnreadNotifications } from '@/features/notifications/useUnreadNotifications';

export function Sidebar({ onCreate }: { onCreate: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const unreadAlerts = useUnreadNotifications();

  // Messages are intentionally omitted here: on desktop the persistent right
  // rail (MessagesRail) handles conversations, so a nav item would be redundant.
  const items: { to: string; icon: React.ReactNode; label: string; badge?: number }[] = [
    { to: '/feed', icon: <TrendingUp size={20} />, label: t('nav.feed') },
    { to: '/map', icon: <MapPin size={20} />, label: t('nav.map') },
    { to: '/notifications', icon: <Bell size={20} />, label: t('nav.alerts'), badge: unreadAlerts },
    { to: '/profile', icon: <User size={20} />, label: t('nav.profile') },
  ];

  return (
    <aside className="hidden lg:flex w-60 flex-shrink-0 flex-col border-r border-border bg-card/60 px-3 py-5">
      <div className="flex items-center gap-2 px-2 mb-6">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
        >
          <Mountain size={16} className="text-white" />
        </div>
        <span
          className="font-bold text-base truncate"
          style={{ fontFamily: 'Barlow Condensed, sans-serif', letterSpacing: '0.01em' }}
        >
          {t('brand')}
        </span>
      </div>

      <nav className="flex flex-col gap-1">
        {items.map((item) => {
          const active = pathname === item.to || pathname.startsWith(item.to + '/');
          const badge = item.badge ?? 0;
          return (
            <button
              key={item.to}
              onClick={() => navigate(item.to)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors relative"
              style={{
                background: active ? 'rgba(240,112,48,0.12)' : 'transparent',
                color: active ? '#f07030' : 'var(--muted-foreground)',
              }}
            >
              <div className="relative flex-shrink-0">
                {item.icon}
                <CountBadge count={badge} />
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <button
        onClick={onCreate}
        className="mt-4 flex items-center justify-center gap-2 py-2.5 rounded-xl font-semibold text-sm text-white transition-opacity active:opacity-75"
        style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
      >
        <Plus size={18} />
        {t('nav.create')}
      </button>
    </aside>
  );
}
