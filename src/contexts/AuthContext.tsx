import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  auth,
  authFetch,
  completeGoogleRedirectIfAny,
  consumePendingRedirectRole,
  getServerSessionToken,
  logOut,
  savePendingRedirectRole,
  setServerSessionToken,
  signInWithGoogle,
} from '../lib/firebase.ts';
import type { AppRole, AppUser, FarmerProfile, Language, ProviderProfile } from '../types/dartimitr.ts';

export interface PasswordRegisterPayload {
  role: 'farmer' | 'provider';
  fullName: string;
  email: string;
  phone: string;
  password: string;
  district: string;
  location: string;
  preferredLanguage: Language;
  businessName?: string;
  address?: string;
}

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  appUser: AppUser | null;
  farmerProfile: FarmerProfile | null;
  providerProfile: ProviderProfile | null;
  intendedRole: AppRole | null;
  loading: boolean;
  suspended: boolean;
  error: string | null;
  clearError: () => void;
  login: (targetRole?: AppRole) => Promise<void>;
  loginWithPassword: (payload: {
    identifier: string;
    password: string;
    expectedRole?: AppRole;
    rememberMe?: boolean;
  }) => Promise<void>;
  registerWithPassword: (payload: PasswordRegisterPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  completeOnboarding: (payload: {
    role: 'farmer' | 'provider';
    fullName: string;
    phone: string;
    district: string;
    location: string;
    preferredLanguage: Language;
    businessName?: string;
  }) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [farmerProfile, setFarmerProfile] = useState<FarmerProfile | null>(null);
  const [providerProfile, setProviderProfile] = useState<ProviderProfile | null>(null);
  const [intendedRole, setIntendedRole] = useState<AppRole | null>(null);
  const [loading, setLoading] = useState(true);
  const [suspended, setSuspended] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const intendedRoleRef = React.useRef<AppRole | null>(null);
  const setRoleIntent = (role: AppRole | null) => {
    intendedRoleRef.current = role;
    setIntendedRole(role);
  };

  const clearError = useCallback(() => setError(null), []);

  const syncWithServer = useCallback(async () => {
    setError(null);
    const portalRole = intendedRoleRef.current;

    // If authenticated via Email/Password server session, reload /api/auth/me
    if (getServerSessionToken()) {
      const meRes = await authFetch('/api/auth/me');
      if (!meRes.ok) {
        setServerSessionToken(null);
        setAppUser(null);
        setFarmerProfile(null);
        setProviderProfile(null);
        return;
      }
      const meData = (await meRes.json()) as {
        user: AppUser;
        farmerProfile: FarmerProfile | null;
        providerProfile: ProviderProfile | null;
      };
      setAppUser(meData.user);
      setFarmerProfile(meData.farmerProfile);
      setProviderProfile(meData.providerProfile);
      setSuspended(meData.user.status !== 'active');
      return;
    }

    const res = await authFetch('/api/auth/sync', { method: 'POST' });
    const data = (await res.json().catch(() => ({}))) as {
      user?: AppUser;
      suspended?: boolean;
      error?: string;
    };
    if (!res.ok) {
      throw new Error(data.error || 'Failed to sync your account.');
    }
    if (data.user) {
      // Strictly reject non-admin users who tried to enter via Admin Login
      if (portalRole === 'admin' && data.user.role !== 'admin') {
        setRoleIntent(null);
        await logOut();
        setAppUser(null);
        setFarmerProfile(null);
        setProviderProfile(null);
        setSuspended(false);
        setError(
          'This Google account is not authorized for Admin access. Please sign in using Farmer or Service Provider login.',
        );
        return;
      }

      setAppUser(data.user);
      setSuspended(Boolean(data.suspended));
      if (data.user.status === 'active') {
        const meRes = await authFetch('/api/auth/me');
        if (meRes.ok) {
          const meData = (await meRes.json()) as {
            user: AppUser;
            farmerProfile: FarmerProfile | null;
            providerProfile: ProviderProfile | null;
          };
          setAppUser(meData.user);
          setFarmerProfile(meData.farmerProfile);
          setProviderProfile(meData.providerProfile);
        }
      }
      if (data.user.onboardingCompleted) {
        setRoleIntent(null);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;

    // Resolve any pending Google Sign-In redirect (used on Android / Appilix WebView)
    void completeGoogleRedirectIfAny()
      .then((cred) => {
        if (!active || !cred) return;
        const savedRole = consumePendingRedirectRole();
        if (savedRole === 'admin' || savedRole === 'farmer' || savedRole === 'provider') {
          setRoleIntent(savedRole);
        }
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to complete Google Sign-In.');
        setLoading(false);
      });

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      setFirebaseUser(fbUser);
      if (getServerSessionToken()) {
        setLoading(false);
        return;
      }
      if (!fbUser) {
        setAppUser(null);
        setFarmerProfile(null);
        setProviderProfile(null);
        setSuspended(false);
        setLoading(false);
        return;
      }
      const savedRole = consumePendingRedirectRole();
      if (savedRole === 'admin' || savedRole === 'farmer' || savedRole === 'provider') {
        setRoleIntent(savedRole);
      }
      try {
        await syncWithServer();
      } catch (err) {
        console.error('Auth sync error:', err);
        setError(err instanceof Error ? err.message : 'Unable to connect to your account.');
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncWithServer]);

  const login = async (targetRole?: AppRole) => {
    setError(null);
    setServerSessionToken(null);
    setRoleIntent(targetRole ?? null);
    setLoading(true);
    try {
      await signInWithGoogle(targetRole ?? null);
    } catch (err) {
      savePendingRedirectRole(null);
      setRoleIntent(null);
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled or failed.';
      setError(msg);
      setLoading(false);
      throw err;
    }
  };

  const loginWithPassword = async (payload: {
    identifier: string;
    password: string;
    expectedRole?: AppRole;
    rememberMe?: boolean;
  }) => {
    setError(null);
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: AppUser;
      farmerProfile?: FarmerProfile | null;
      providerProfile?: ProviderProfile | null;
      error?: string;
    };
    if (!res.ok || !data.token || !data.user) {
      const msg = data.error || 'Unable to log in. Please check your credentials.';
      setError(msg);
      throw new Error(msg);
    }
    setServerSessionToken(data.token);
    setRoleIntent(null);
    setAppUser(data.user);
    setFarmerProfile(data.farmerProfile ?? null);
    setProviderProfile(data.providerProfile ?? null);
    setSuspended(data.user.status !== 'active');
  };

  const registerWithPassword = async (payload: PasswordRegisterPayload) => {
    setError(null);
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as {
      token?: string;
      user?: AppUser;
      farmerProfile?: FarmerProfile | null;
      providerProfile?: ProviderProfile | null;
      error?: string;
    };
    if (!res.ok || !data.token || !data.user) {
      const msg = data.error || 'Unable to create your account.';
      setError(msg);
      throw new Error(msg);
    }
    setServerSessionToken(data.token);
    setRoleIntent(null);
    setAppUser(data.user);
    setFarmerProfile(data.farmerProfile ?? null);
    setProviderProfile(data.providerProfile ?? null);
    setSuspended(data.user.status !== 'active');
  };

  const logout = async () => {
    const activeToken = getServerSessionToken();
    setRoleIntent(null);
    if (activeToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${activeToken}` },
        });
      } catch {
        // ignore logout network errors
      }
      setServerSessionToken(null);
    }
    try {
      await logOut();
    } catch {
      // ignore Firebase signOut if local session only
    }
    setAppUser(null);
    setFarmerProfile(null);
    setProviderProfile(null);
    setSuspended(false);
  };

  const refreshProfile = async () => {
    if (!auth.currentUser && !getServerSessionToken()) return;
    await syncWithServer();
  };

  const completeOnboarding = async (payload: {
    role: 'farmer' | 'provider';
    fullName: string;
    phone: string;
    district: string;
    location: string;
    preferredLanguage: Language;
    businessName?: string;
  }) => {
    const res = await authFetch('/api/auth/onboard', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { user?: AppUser; error?: string };
    if (!res.ok) {
      throw new Error(data.error || 'Could not complete registration.');
    }
    setRoleIntent(null);
    await syncWithServer();
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        appUser,
        farmerProfile,
        providerProfile,
        intendedRole,
        loading,
        suspended,
        error,
        clearError,
        login,
        loginWithPassword,
        registerWithPassword,
        logout,
        refreshProfile,
        completeOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
