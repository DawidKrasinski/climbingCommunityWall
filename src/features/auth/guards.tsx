/**
 * Route guards — session required; onboarded required for app shell routes.
 *
 * @see docs/core-loop.md
 */

import { Navigate, useLocation } from 'react-router';
import type { ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { Spinner } from '@/components/shared/EmptyState';

/** Requires an authenticated, onboarded user. Redirects otherwise. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { session, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner />
      </div>
    );
  }
  if (!session) return <Navigate to="/" replace state={{ from: location }} />;
  if (profile && !profile.onboarded) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
}

/** For landing/auth pages: send signed-in users straight to the feed. */
export function RedirectIfAuthed({ children }: { children: ReactNode }) {
  const { session, profile, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Spinner />
      </div>
    );
  }
  if (session) {
    return <Navigate to={profile && !profile.onboarded ? '/onboarding' : '/feed'} replace />;
  }
  return <>{children}</>;
}
