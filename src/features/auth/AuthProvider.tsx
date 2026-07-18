/**
 * Supabase session + profile context for the whole app.
 * Auto-provisions a profile row if the DB trigger did not run.
 *
 * @see docs/core-loop.md
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase/client';
import type { Profile } from '@/lib/supabase/database.types';

interface AuthContextValue {
  session: Session | null;
  userId: string | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/** Root provider — mount once in `App.tsx`. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const userId = session?.user.id ?? null;

  // Loads the profile, auto-provisioning a row if it is missing. This keeps the
  // app usable even when the DB-side handle_new_user() trigger isn't installed
  // (the previous cause of the profile screen never loading / 404).
  async function loadProfile(user: User) {
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (data) {
      setProfile(data as Profile);
      return;
    }

    const name =
      (user.user_metadata?.name as string | undefined) ||
      user.email?.split('@')[0] ||
      'Climber';
    await supabase
      .from('profiles')
      .upsert({ id: user.id, name }, { onConflict: 'id', ignoreDuplicates: true });

    const { data: created } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();
    setProfile((created as Profile) ?? null);
  }

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      if (data.session) await loadProfile(data.session.user);
      setLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, next) => {
      setSession(next);
      if (next) await loadProfile(next.user);
      else setProfile(null);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      userId,
      profile,
      loading,
      refreshProfile: async () => {
        if (session?.user) await loadProfile(session.user);
      },
      signOut: async () => {
        await supabase.auth.signOut();
      },
    }),
    [session, userId, profile, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Access auth state; throws if used outside {@link AuthProvider}. */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
