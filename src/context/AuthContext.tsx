import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isAdminFromUser, supabase, type UserProfile } from '../lib/supabase';
import type { ShippingOption } from '../data/catalogPrices';

interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  phone: string;
  defaultAddress: string;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signUp: (params: SignUpParams) => Promise<{ error?: string; needsEmailConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  saveProfile: (updates: {
    full_name: string;
    phone: string;
    default_address: string;
    preferred_shipping: ShippingOption;
  }) => Promise<{ error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const ensureAndLoadProfile = useCallback(async (activeUser: User | null) => {
    if (!activeUser) {
      setProfile(null);
      return;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', activeUser.id)
      .maybeSingle();

    if (!error && data) {
      setProfile(data as UserProfile);
      return;
    }

    const meta = (activeUser.user_metadata || {}) as Record<string, unknown>;
    const fullName =
      typeof meta.full_name === 'string'
        ? meta.full_name
        : typeof meta.name === 'string'
        ? meta.name
        : '';

    const initialRow = {
      id: activeUser.id,
      email: activeUser.email || '',
      full_name: fullName,
      phone: typeof meta.phone === 'string' ? meta.phone : '',
      default_address: typeof meta.default_address === 'string' ? meta.default_address : '',
      preferred_shipping: 'brunei-muara' as ShippingOption,
      role: isAdminFromUser(activeUser) ? ('admin' as const) : ('customer' as const),
    };

    const { data: created } = await supabase
      .from('profiles')
      .upsert(initialRow, { onConflict: 'id' })
      .select('*')
      .maybeSingle();

    if (created) {
      setProfile(created as UserProfile);
    } else {
      setProfile(initialRow);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      const nextSession = data.session ?? null;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      await ensureAndLoadProfile(nextSession?.user ?? null);
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      void ensureAndLoadProfile(nextSession?.user ?? null);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [ensureAndLoadProfile]);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: error.message };
    }
    if (data.user) {
      await ensureAndLoadProfile(data.user);
    }
    return {};
  };

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin + window.location.pathname,
      },
    });
    if (error) {
      if (error.message.toLowerCase().includes('provider is not enabled')) {
        return {
          error:
            'Log masuk Google belum diaktifkan di papan pemuka Supabase (Authentication → Providers → Google). Sila guna emel & kata laluan atau aktifkan Google OAuth terlebih dahulu.',
        };
      }
      return { error: error.message };
    }
    return {};
  };

  const signUp = async ({ email, password, fullName, phone, defaultAddress }: SignUpParams) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          full_name: fullName.trim(),
          phone: phone.trim(),
          default_address: defaultAddress.trim(),
        },
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (data.session && data.user) {
      await supabase.from('profiles').upsert(
        {
          id: data.user.id,
          email: data.user.email || email.trim(),
          full_name: fullName.trim(),
          phone: phone.trim(),
          default_address: defaultAddress.trim(),
          preferred_shipping: 'brunei-muara',
          role: 'customer',
        },
        { onConflict: 'id' }
      );
      await ensureAndLoadProfile(data.user);
      return { needsEmailConfirmation: false };
    }

    return { needsEmailConfirmation: true };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  const saveProfile = async (updates: {
    full_name: string;
    phone: string;
    default_address: string;
    preferred_shipping: ShippingOption;
  }) => {
    if (!user) {
      return { error: 'Anda mesti log masuk terlebih dahulu.' };
    }

    const payload = {
      id: user.id,
      email: user.email || '',
      full_name: updates.full_name.trim(),
      phone: updates.phone.trim(),
      default_address: updates.default_address.trim(),
      preferred_shipping: updates.preferred_shipping,
    };

    const { data, error } = await supabase
      .from('profiles')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();

    if (error) {
      return { error: error.message };
    }

    setProfile(data as UserProfile);
    return {};
  };

  const refreshProfile = async () => {
    await ensureAndLoadProfile(user);
  };

  const isAdmin = isAdminFromUser(user);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        isAdmin,
        loading,
        signIn,
        signInWithGoogle,
        signUp,
        signOut,
        saveProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
