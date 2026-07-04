import { BrowserRouter } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import '@/lib/i18n/config';
import { queryClient } from '@/lib/queryClient';
import { isSupabaseConfigured } from '@/lib/supabase/client';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { MissingConfig } from '@/components/layout/MissingConfig';
import { ChatPopupProvider } from '@/features/messaging/ChatPopupContext';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { AppRoutes } from './AppRoutes';

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <div className="dark bg-background text-foreground min-h-[100dvh] flex justify-center">
        <div className="w-full max-w-md flex flex-col" style={{ height: '100dvh' }}>
          <MissingConfig />
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <ChatPopupProvider>
              <AppRoutes />
            </ChatPopupProvider>
            <Toaster position="top-center" theme="dark" />
          </BrowserRouter>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
