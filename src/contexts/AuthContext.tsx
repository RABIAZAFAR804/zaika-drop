import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import {
  User,
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { BRAND_CONFIG } from '../config/brand';
import { auth, db, googleProvider, testFirestoreConnection } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  clearAuthError: () => void;
  signInWithGoogle: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function friendlyAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : '';

  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Sign-in window was closed before completing. Please click "Continue with Google" again.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This preview domain is not authorized in Firebase Authentication yet. Please contact the app owner or open the published URL.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google. Please check your internet connection and retry.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Google Sign-In is not enabled for this Firebase project yet.';
  }
  return 'Could not complete Google Sign-In. Please try again in a moment.';
}

async function syncUserProfile(user: User) {
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        email: user.email ?? '',
        displayName: user.displayName || user.email?.split('@')[0] || `${BRAND_CONFIG.name} Customer`,
        photoURL: user.photoURL ?? '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          displayName: user.displayName || snap.data().displayName || `${BRAND_CONFIG.name} Customer`,
          photoURL: user.photoURL ?? snap.data().photoURL ?? '',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (error) {
    // Non-blocking profile sync so sign-in never fails if rules/network momentarily lag
    console.warn('User profile sync skipped:', error);
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    void testFirestoreConnection();
    void setPersistence(auth, browserLocalPersistence).catch(() => {
      // ignore if browser restricts local persistence
    });

    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        setUser(firebaseUser);
        setAuthReady(true);
        if (firebaseUser) {
          void syncUserProfile(firebaseUser);
        }
      },
      (err) => {
        console.error('Auth state listener error:', err);
        setAuthReady(true);
      }
    );

    return () => unsubscribe();
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user) {
        setUser(cred.user);
        void syncUserProfile(cred.user);
        return true;
      }
      return false;
    } catch (err) {
      console.error('Google Sign-In error:', err);
      setAuthError(friendlyAuthError(err));
      return false;
    } finally {
      setSigningIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setUser(null);
    } catch (err) {
      console.error('Sign-out error:', err);
    }
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{ user, authReady, signingIn, authError, clearAuthError, signInWithGoogle, logout }}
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
