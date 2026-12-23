import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'customer';
}

interface AuthContextValue {
  user: AppUser | null;
  token: string | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  adminConfigured: boolean;
  clearAuthError: () => void;
  refreshBootstrapStatus: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (displayName: string, email: string, password: string) => Promise<boolean>;
  setupAdminPassword: (password: string, displayName?: string) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Keep session token strictly in React memory (never localStorage/sessionStorage)
  const [user, setUser] = useState<AppUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState(true);

  const refreshBootstrapStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/bootstrap-status');
      if (res.ok) {
        const data = await parseJsonSafe(res);
        setAdminConfigured(Boolean(data.adminConfigured));
      }
    } catch {
      // Keep UI usable even if status probe briefly fails
    }
  }, []);

  useEffect(() => {
    let active = true;
    void refreshBootstrapStatus().finally(() => {
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
    };
  }, [refreshBootstrapStatus]);

  const loginWithEmail = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await parseJsonSafe(res);
      if (!res.ok || !data.user || typeof data.token !== 'string') {
        setAuthError(
          typeof data.error === 'string'
            ? data.error
            : 'Incorrect email or password. Please try again.'
        );
        return false;
      }
      setUser(data.user as AppUser);
      setToken(data.token);
      return true;
    } catch {
      setAuthError('Could not reach the server. Please try again.');
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signUpWithEmail = useCallback(
    async (displayName: string, email: string, password: string): Promise<boolean> => {
      setAuthError(null);
      setSigningIn(true);
      try {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ displayName, email, password }),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok || !data.user || typeof data.token !== 'string') {
          setAuthError(
            typeof data.error === 'string'
              ? data.error
              : 'Could not create your account. Please try again.'
          );
          return false;
        }
        setUser(data.user as AppUser);
        setToken(data.token);
        return true;
      } catch {
        setAuthError('Could not reach the server. Please try again.');
        return false;
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const setupAdminPassword = useCallback(
    async (password: string, displayName?: string): Promise<boolean> => {
      setAuthError(null);
      setSigningIn(true);
      try {
        const res = await fetch('/api/auth/setup-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password, displayName }),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok || !data.user || typeof data.token !== 'string') {
          setAuthError(
            typeof data.error === 'string'
              ? data.error
              : 'Could not finish admin setup. Please try again.'
          );
          return false;
        }
        setUser(data.user as AppUser);
        setToken(data.token);
        setAdminConfigured(true);
        return true;
      } catch {
        setAuthError('Could not reach the server. Please try again.');
        return false;
      } finally {
        setSigningIn(false);
      }
    },
    []
  );

  const logout = useCallback(async () => {
    setAuthError(null);
    setUser(null);
    setToken(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        authReady,
        signingIn,
        authError,
        adminConfigured,
        clearAuthError,
        refreshBootstrapStatus,
        loginWithEmail,
        signUpWithEmail,
        setupAdminPassword,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
