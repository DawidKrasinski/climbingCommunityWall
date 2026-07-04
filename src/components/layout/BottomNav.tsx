import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { TrendingUp, MapPin, Plus, MessageCircle, User } from 'lucide-react';
import { CountBadge } from '@/components/shared/CountBadge';
import { useUnreadMessages } from '@/features/messaging/useUnreadMessages';

const VB_W = 375;
const VB_H = 64;
const FAB_R = 28; // w-14 / 2
const FAB_GAP = 4;
const ARC_R = FAB_R + FAB_GAP;
const CX = VB_W / 2;
const ARC_L = CX - ARC_R;
const ARC_R_EDGE = CX + ARC_R;

/** Semicircular cradle — smooth arc 4px from the FAB, dipping 4px below its bottom edge. */
const NAV_BG_PATH = `M0,0 H${ARC_L} A${ARC_R},${ARC_R} 0 0 1 ${ARC_R_EDGE},0 H${VB_W} V${VB_H} H0 Z`;
const NAV_TOP_EDGE = `M0,0 H${ARC_L} A${ARC_R},${ARC_R} 0 0 1 ${ARC_R_EDGE},0 H${VB_W}`;

export function BottomNav({ onCreate }: { onCreate: () => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const unread = useUnreadMessages();

  const tabs = [
    { to: '/feed', icon: <TrendingUp size={20} />, label: t('nav.feed') },
    { to: '/map', icon: <MapPin size={20} />, label: t('nav.map') },
    { to: '/messages', icon: <MessageCircle size={20} />, label: t('nav.messages'), badge: unread },
    { to: '/profile', icon: <User size={20} />, label: t('nav.profile') },
  ];

  return (
    <nav
      className="relative z-30 flex-shrink-0 overflow-visible"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <div className="relative h-16">
        {/* Bar shape + soft elevation like the reference */}
        <svg
          className="absolute inset-0 h-16 w-full drop-shadow-[0_-2px_16px_rgba(0,0,0,0.06)]"
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          preserveAspectRatio="none"
          aria-hidden
        >
          <path d={NAV_BG_PATH} fill="var(--card)" fillOpacity={0.97} />
          <path
            d={NAV_TOP_EDGE}
            fill="none"
            stroke="var(--border)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* FAB — half above the bar, centred on the cradle */}
        <button
          type="button"
          onClick={onCreate}
          aria-label={t('nav.create')}
          className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full flex items-center justify-center text-white shadow-[0_4px_14px_rgba(240,112,48,0.45)] transition-transform active:scale-90"
          style={{ background: 'linear-gradient(135deg,#f07030,#d95e20)' }}
        >
          <Plus size={28} strokeWidth={2.25} />
        </button>

        <div className="relative z-10 grid h-16 grid-cols-5 items-center px-2">
          {tabs.slice(0, 2).map((tab) => (
            <NavTab key={tab.to} tab={tab} active={isActive(pathname, tab.to)} onNavigate={navigate} />
          ))}
          <div aria-hidden />
          {tabs.slice(2).map((tab) => (
            <NavTab key={tab.to} tab={tab} active={isActive(pathname, tab.to)} onNavigate={navigate} />
          ))}
        </div>
      </div>
    </nav>
  );
}

function isActive(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(to + '/');
}

function NavTab({
  tab,
  active,
  onNavigate,
}: {
  tab: {
    to: string;
    icon: ReactNode;
    label: string;
    badge?: number;
  };
  active: boolean;
  onNavigate: (to: string) => void;
}) {
  const color = active ? '#f07030' : 'var(--muted-foreground)';

  return (
    <button
      type="button"
      onClick={() => onNavigate(tab.to)}
      className="flex flex-col items-center gap-0.5 py-1"
    >
      <div className="relative" style={{ color }}>
        {tab.icon}
        <CountBadge count={tab.badge ?? 0} />
      </div>
      <span className="text-[10px] font-medium" style={{ color }}>
        {tab.label}
      </span>
    </button>
  );
}
