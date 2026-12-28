import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export interface AppUser {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'customer' | 'partner' | 'rider';
}

interface AuthContextValue {
  user: AppUser | null;
  token: string | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  adminConfigured: boolean;
  adminUsesEnvSecret: boolean;
  googleConfigured: boolean;
  googleSetupUri: string | null;
  clearAuthError: () => void;
  refreshBootstrapStatus: () => Promise<void>;
  signInWithGoogle: () => Promise<boolean>;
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
  // Keep session token strictly in React memory (Google OAuth uses HttpOnly cookie on server)
  const [user, setUser] = useState<AppUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminUsesEnvSecret, setAdminUsesEnvSecret] = useState(false);
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [googleSetupUri, setGoogleSetupUri] = useState<string | null>(null);

  const popupRef = useRef<Window | null>(null);
  const googleResolverRef = useRef<((ok: boolean) => void) | null>(null);

  const refreshBootstrapStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/bootstrap-status', { credentials: 'include' });
      if (res.ok) {
        const data = await parseJsonSafe(res);
        setAdminConfigured(Boolean(data.adminConfigured));
        setAdminUsesEnvSecret(Boolean(data.adminUsesEnvSecret));
        setGoogleConfigured(Boolean(data.googleConfigured));
      }
    } catch {
      // keep usable
    }
  }, []);

  const refreshSession = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch('/api/auth/session', { credentials: 'include' });
      if (!res.ok) return false;
      const data = await parseJsonSafe(res);
      if (data.user && typeof data.token === 'string') {
        setUser(data.user as AppUser);
        setToken(data.token);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([refreshBootstrapStatus(), refreshSession()]).finally(() => {
      if (active) setAuthReady(true);
    });
    return () => {
      active = false;
    };
  }, [refreshBootstrapStatus, refreshSession]);

  // Listen for exact same-origin OAuth popup completion messages
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef.current && event.source && event.source !== popupRef.current) return;
      const msg = event.data as { type?: string; error?: string } | null;
      if (!msg || typeof msg !== 'object') return;

      if (msg.type === 'OAUTH_AUTH_SUCCESS') {
        void refreshSession().then((ok) => {
          setSigningIn(false);
          setAuthError(null);
          popupRef.current = null;
          googleResolverRef.current?.(ok);
          googleResolverRef.current = null;
        });
      } else if (msg.type === 'OAUTH_AUTH_ERROR') {
        setSigningIn(false);
        setAuthError(msg.error || 'Google sign-in could not be completed.');
        popupRef.current = null;
        googleResolverRef.current?.(false);
        googleResolverRef.current = null;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [refreshSession]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setGoogleSetupUri(null);
    setSigningIn(true);

    try {
      const res = await fetch('/api/auth/google/url', { credentials: 'include' });
      const data = await parseJsonSafe(res);

      if (!res.ok || data.configured === false || typeof data.url !== 'string') {
        setSigningIn(false);
        const uri =
          typeof data.redirectUri === 'string'
            ? data.redirectUri
            : `${window.location.origin}/auth/callback`;
        setGoogleSetupUri(uri);
        setAuthError(
          'To enable Sign in with Google, add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Settings → Secrets.'
        );
        return false;
      }

      const authWindow = window.open(data.url, 'oauth_popup', 'width=520,height=660');
      if (!authWindow) {
        setSigningIn(false);
        setAuthError('Popup was blocked. Please allow popups for this site and try again.');
        return false;
      }

      popupRef.current = authWindow;

      return await new Promise<boolean>((resolve) => {
        googleResolverRef.current = resolve;

        const poll = window.setInterval(() => {
          if (authWindow.closed) {
            window.clearInterval(poll);
            if (googleResolverRef.current) {
              void refreshSession().then((ok) => {
                setSigningIn(false);
                popupRef.current = null;
                googleResolverRef.current?.(ok);
                googleResolverRef.current = null;
              });
            }
          }
        }, 500);
      });
    } catch {
      setSigningIn(false);
      setAuthError('Could not start Google sign-in. Please try again.');
      return false;
    }
  }, [refreshSession]);

  const loginWithEmail = useCallback(async (email: string, password: string): Promise<boolean> => {
    setAuthError(null);
    setGoogleSetupUri(null);
    setSigningIn(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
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
      setGoogleSetupUri(null);
      setSigningIn(true);
      try {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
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
      setGoogleSetupUri(null);
      setSigningIn(true);
      try {
        const res = await fetch('/api/auth/setup-admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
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
    setGoogleSetupUri(null);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // clear locally regardless
    }
    setUser(null);
    setToken(null);
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
    setGoogleSetupUri(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        authReady,
        signingIn,
        authError,
        adminConfigured,
        adminUsesEnvSecret,
        googleConfigured,
        googleSetupUri,
        clearAuthError,
        refreshBootstrapStatus,
        signInWithGoogle,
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
