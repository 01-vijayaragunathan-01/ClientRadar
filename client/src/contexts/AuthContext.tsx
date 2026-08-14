// ─── Auth Context ─────────────────────────────────────────────────────────────

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthUser, LoginCredentials, RegisterData } from '@/types/auth';
import { authService } from '@/services/authService';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  /** True until the initial session probe resolves — routes must wait on this. */
  isLoading: boolean;
  /** Set when the API could not be reached at all, so the UI can say so. */
  connectionError: string | null;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Ask the server who we are on mount. The cookie is HTTP-only, so this round
  // trip is the only way to know whether a session exists.
  useEffect(() => {
    let cancelled = false;

    authService
      .getCurrentUser()
      .then((restored) => {
        if (!cancelled) setUser(restored);
      })
      .catch((error: Error) => {
        // A dead API must not trap the visitor on a loading screen — the public
        // pages work fine without a session.
        if (!cancelled) setConnectionError(error.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    setUser(await authService.login(credentials));
    setConnectionError(null);
  }, []);

  const register = useCallback(async (data: RegisterData) => {
    setUser(await authService.register(data));
    setConnectionError(null);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const completeOnboarding = useCallback(async () => {
    const updated = await authService.completeOnboarding();
    if (updated) setUser(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        connectionError,
        login,
        register,
        logout,
        completeOnboarding,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider');
  return ctx;
}
