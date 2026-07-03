import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TrendingUp, MapPin, Plus, MessageCircle, User } from 'lucide-react';
import { useUnreadMessages } from '@/features/messaging/useUnreadMessages';

export function BottomNav({ onCreate }: { onCreate: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const unread = useUnreadMessages();

  const tabs = [
    { to: '/feed', icon: <TrendingUp size={20} />, label: t('nav.feed') },
    { to: '/map', icon: <MapPin size={20} />, label: t('nav.map') },
    { special: true as const },
    { to: '/messages', icon: <MessageCircle size={20} />, label: t('nav.messages'), badge: unread },
    { to: '/profile', icon: <User size={20} />, label: t('nav.profile') },
  ];

  return (
    <div className="flex-shrink-0 border-t border-border bg-card/95 backdrop-blur-md">
      <div className="flex items-center justify-around h-16 px-2">
        {tabs.map((tab, i) => {
          if ('special' in tab) {
            return (
              <button
                key="create"
                onClick={onCreate}
                aria-label={t('nav.create')}
                className="w-12 h-12 rounded-full flex items-center justify-center text-white shadow-lg transition-transform active:scale-90"
                style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
              >
                <Plus size={24} />
              </button>
            );
          }
          const active = pathname === tab.to || pathname.startsWith(tab.to + '/');
          return (
            <button
              key={tab.to ?? i}
              onClick={() => navigate(tab.to!)}
              className="flex flex-col items-center gap-0.5 py-1 px-3 relative"
            >
              {active && (
                <div className="absolute -top-px left-1/2 -translate-x-1/2 w-5 h-0.5 bg-primary rounded-full" />
              )}
              <div style={{ color: active ? '#f07030' : 'var(--muted-foreground)' }}>{tab.icon}</div>
              <span
                className="text-[10px] font-medium"
                style={{ color: active ? '#f07030' : 'var(--muted-foreground)' }}
              >
                {tab.label}
              </span>
              {!!tab.badge && tab.badge > 0 && (
                <span className="absolute -top-0.5 right-1 w-4 h-4 rounded-full bg-primary text-white text-[9px] flex items-center justify-center font-bold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
