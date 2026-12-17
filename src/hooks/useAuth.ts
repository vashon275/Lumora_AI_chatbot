import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ensureGuestAuth,
  getClientIdToken,
  isFirebaseConfigured,
  signInWithGoogle,
  signOutAndContinueAsGuest,
  subscribeAuthState,
} from '../lib/firebase';

export interface AuthState {
  configured: boolean;
  user: User | null;
  loading: boolean;
  isGuest: boolean;
  displayName: string | null;
  isAdmin: boolean;
  adminChecked: boolean;
  authError: string | null;
  signInGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

function isClientEnvAdmin(uid: string): boolean {
  const raw = import.meta.env.VITE_ADMIN_UIDS as string | undefined;
  if (!raw || !uid) return false;
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
    .includes(uid);
}

export function useAuth(): AuthState {
  const configured = isFirebaseConfigured();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(configured);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [adminChecked, setAdminChecked] = useState<boolean>(!configured);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      setLoading(false);
      setAdminChecked(true);
      return;
    }

    let cancelled = false;

    const unsubscribe = subscribeAuthState((nextUser) => {
      if (cancelled) return;

      if (!nextUser) {
        setUser(null);
        setIsAdmin(false);
        setAdminChecked(false);
        void ensureGuestAuth().finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
        return;
      }

      setUser(nextUser);
      setLoading(false);
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [configured]);

  useEffect(() => {
    if (!configured) {
      setIsAdmin(false);
      setAdminChecked(true);
      return;
    }

    if (!user) {
      setIsAdmin(false);
      setAdminChecked(false);
      return;
    }

    let cancelled = false;
    setAdminChecked(false);

    const checkAdmin = async () => {
      if (isClientEnvAdmin(user.uid)) {
        if (!cancelled) {
          setIsAdmin(true);
          setAdminChecked(true);
        }
        return;
      }

      try {
        const token = await getClientIdToken();
        if (!token) {
          if (!cancelled) {
            setIsAdmin(false);
            setAdminChecked(true);
          }
          return;
        }

        const response = await fetch('/api/me', {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          if (!cancelled) {
            setIsAdmin(false);
            setAdminChecked(true);
          }
          return;
        }

        const data = (await response.json()) as { isAdmin?: boolean };
        if (!cancelled) {
          setIsAdmin(Boolean(data.isAdmin));
          setAdminChecked(true);
        }
      } catch {
        if (!cancelled) {
          setIsAdmin(false);
          setAdminChecked(true);
        }
      }
    };

    void checkAdmin();

    return () => {
      cancelled = true;
    };
  }, [configured, user]);

  const signInGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Google sign-in could not be completed. Please try again.');
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    try {
      await signOutAndContinueAsGuest();
    } catch {
      setAuthError('Could not sign out right now. Please try again.');
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const isGuest = !user || user.isAnonymous;
  const displayName =
    user && !user.isAnonymous
      ? user.displayName?.trim() || 'Signed-in User'
      : null;

  return {
    configured,
    user,
    loading,
    isGuest,
    displayName,
    isAdmin,
    adminChecked,
    authError,
    signInGoogle,
    signOutUser,
    clearAuthError,
  };
}
