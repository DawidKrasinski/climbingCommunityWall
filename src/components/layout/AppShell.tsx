import { useState } from 'react';
import { Outlet } from 'react-router';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { CreateSheet } from '@/features/create/CreateSheet';
import { MessagesRail } from '@/features/messaging/MessagesRail';
import { useIsDesktop } from '@/lib/useIsDesktop';

export function AppShell() {
  const [showCreate, setShowCreate] = useState(false);
  const isDesktop = useIsDesktop();

  return (
    <div className="flex w-full" style={{ height: '100dvh' }}>
      {isDesktop && <Sidebar onCreate={() => setShowCreate(true)} />}

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Mobile: full width. Desktop: a centered reading column with borders. */}
        <div className="flex-1 flex justify-center overflow-hidden">
          <div className="w-full lg:max-w-2xl lg:border-x border-border flex flex-col overflow-hidden">
            <Outlet />
          </div>
        </div>

        {!isDesktop && <BottomNav onCreate={() => setShowCreate(true)} />}
      </div>

      {/* Third column: persistent conversation list (desktop only) */}
      {isDesktop && <MessagesRail />}

      {showCreate && <CreateSheet onClose={() => setShowCreate(false)} />}
    </div>
  );
}

/** Centered, phone-width column for focused flows (auth, chat, create forms). */
export function PhoneLayout() {
  return (
    <div className="min-h-[100dvh] flex justify-center">
      <div
        className="w-full max-w-md flex flex-col overflow-hidden relative"
        style={{ height: '100dvh' }}
      >
        <Outlet />
      </div>
    </div>
  );
}
