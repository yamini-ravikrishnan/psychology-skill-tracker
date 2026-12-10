import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { resolveUsernameToAuthEmail } from '../lib/authIdentity';
import { clearSignedUrlCache } from '../lib/storage';
import type { Profile, RoleCode } from '../types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  role: RoleCode | null;
  loading: boolean;
  authError: string | null;
  signIn: (username: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchVerifiedProfile = useCallback(async (userId: string) => {
    if (!supabase) return null;

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      setAuthError(`Profile verification failed: ${error.message}`);
      return null;
    }

    if (!data || (data.role_code !== 'student' && data.role_code !== 'professor')) {
      setAuthError(
        'Access denied: this account is not one of the two authorised academic profiles (Student or Professor).'
      );
      await supabase.auth.signOut();
      return null;
    }

    setAuthError(null);
    return data as Profile;
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!isSupabaseConfigured || !client) {
      setLoading(false);
      return;
    }

    let active = true;

    const init = async () => {
      const { data, error } = await client.auth.getSession();
      if (!active) return;
      if (error) {
        setAuthError(error.message);
        setLoading(false);
        return;
      }
      setSession(data.session);
      if (data.session?.user) {
        const verified = await fetchVerifiedProfile(data.session.user.id);
        if (active) setProfile(verified);
      }
      if (active) setLoading(false);
    };

    init();

    const { data: listener } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        setLoading(true);
        fetchVerifiedProfile(nextSession.user.id).then((verified) => {
          if (active) {
            setProfile(verified);
            setLoading(false);
          }
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchVerifiedProfile]);

  const signIn = async (username: string, password: string) => {
    if (!supabase) {
      return { error: 'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.' };
    }
    const authEmail = resolveUsernameToAuthEmail(username);
    if (!authEmail) {
      return { error: 'Invalid username or password.' };
    }
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password,
    });
    if (error) {
      return { error: error.message };
    }
    if (data.user) {
      const verified = await fetchVerifiedProfile(data.user.id);
      if (!verified) {
        return { error: 'Account is not authorised for this platform.' };
      }
      setProfile(verified);
    }
    return { error: null };
  };

  const signOut = async () => {
    clearSignedUrlCache();
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  };

  const refreshProfile = async () => {
    if (!session?.user) return;
    const verified = await fetchVerifiedProfile(session.user.id);
    setProfile(verified);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        role: profile?.role_code ?? null,
        loading,
        authError,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
