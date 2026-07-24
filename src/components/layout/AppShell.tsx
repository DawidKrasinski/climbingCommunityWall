import { useState } from 'react';
import { Outlet } from 'react-router';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { CreateSheet } from '@/features/create/CreateSheet';
import { MessagesRail } from '@/features/messaging/MessagesRail';

export function AppShell() {
  const [showCreate, setShowCreate] = useState(false);

  return (
    <div className="flex w-full min-h-0" style={{ height: '100dvh' }}>
      <Sidebar onCreate={() => setShowCreate(true)} />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0 min-h-0">
        <div className="flex-1 flex justify-center overflow-hidden min-h-0">
          <div className="w-full h-full min-h-0 lg:max-w-2xl lg:border-x border-border flex flex-col overflow-hidden">
            <Outlet />
          </div>
        </div>

        <div className="lg:hidden flex-shrink-0">
          <BottomNav onCreate={() => setShowCreate(true)} />
        </div>
      </div>

      <MessagesRail />

      {showCreate && <CreateSheet onClose={() => setShowCreate(false)} />}
    </div>
  );
}

/** Centered, phone-width column for focused flows (auth, chat, create forms). */
export function PhoneLayout() {
  return (
    <div className="min-h-[100dvh] flex justify-center">
      <div
        className="w-full max-w-md lg:max-w-xl flex flex-col overflow-hidden relative"
        style={{ height: '100dvh' }}
      >
        <Outlet />
      </div>
    </div>
  );
}
