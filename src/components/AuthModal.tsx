import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { useAuth } from '../contexts/AuthContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

type AuthMode = 'login' | 'signup' | 'admin_setup';

function GoogleIcon() {
  return (
    <svg className="h-4.5 w-4.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function AuthModal({ open, onClose }: AuthModalProps) {
  const {
    signInWithGoogle,
    loginWithEmail,
    signUpWithEmail,
    setupAdminPassword,
    adminConfigured,
    adminUsesEnvSecret,
    googleSetupUri,
    signingIn,
    authError,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const switchMode = (next: AuthMode) => {
    clearAuthError();
    setMode(next);
    if (next === 'admin_setup') {
      setEmail(BRAND_CONFIG.adminEmail);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    let ok = false;
    if (mode === 'login') {
      ok = await loginWithEmail(email, password);
    } else if (mode === 'signup') {
      ok = await signUpWithEmail(displayName, email, password);
    } else {
      ok = await setupAdminPassword(password, displayName || 'ZaikaDrop Admin');
    }
    if (ok) {
      setPassword('');
      onClose();
    }
  };

  const handleGoogleClick = async () => {
    const ok = await signInWithGoogle();
    if (ok) {
      onClose();
    }
  };

  const handleCopyUri = async () => {
    if (!googleSetupUri) return;
    try {
      await navigator.clipboard.writeText(googleSetupUri);
      setCopiedUri(true);
      window.setTimeout(() => setCopiedUri(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Sign in to ${BRAND_CONFIG.name}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-light-outline-variant bg-light-surface p-6 text-light-on-surface shadow-2xl sm:p-7"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container px-2.5 py-0.5 text-[11px] font-bold text-brand-magenta">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{BRAND_CONFIG.name} Account</span>
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-light-on-surface">
              {mode === 'login'
                ? 'Welcome back'
                : mode === 'signup'
                ? 'Create account'
                : 'First-time admin setup'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant transition-colors hover:text-light-on-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Sign in with Google */}
        <button
          type="button"
          disabled={signingIn}
          onClick={() => void handleGoogleClick()}
          className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-2xl border border-light-outline-variant bg-light-surface px-4 py-2.5 text-sm font-bold text-light-on-surface shadow-xs transition-all hover:border-brand-magenta hover:bg-light-surface-container disabled:opacity-60 cursor-pointer"
        >
          {signingIn ? (
            <Loader2 className="h-4 w-4 animate-spin text-brand-magenta" />
          ) : (
            <GoogleIcon />
          )}
          <span>Continue with Google</span>
        </button>

        <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-light-on-surface-variant">
          <span className="h-px flex-1 bg-light-outline-variant" />
          <span>or with email</span>
          <span className="h-px flex-1 bg-light-outline-variant" />
        </div>

        {/* Email Mode Toggle */}
        <div className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-light-outline-variant bg-light-surface-container p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`rounded-full py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-brand-magenta text-on-brand-magenta shadow-xs'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`rounded-full py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              mode === 'signup'
                ? 'bg-brand-magenta text-on-brand-magenta shadow-xs'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Create Account
          </button>
        </div>

        {authError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-2xl border border-light-error/30 bg-light-error-container p-3 text-xs font-medium text-light-on-error-container"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-light-error" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <p>{authError}</p>
              {googleSetupUri && (
                <div className="flex items-center gap-2 rounded-xl bg-white/80 px-2.5 py-1.5 text-[10px] text-slate-800 dark:bg-black/30 dark:text-slate-100">
                  <span className="min-w-0 flex-1 truncate font-mono">{googleSetupUri}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyUri()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand-magenta px-2 py-0.5 font-bold text-white cursor-pointer"
                  >
                    {copiedUri ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedUri ? 'Copied' : 'Copy URI'}</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={clearAuthError}
                className="font-bold underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
          {mode === 'signup' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-light-on-surface">Full Name</span>
              <div className="flex items-center gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 focus-within:border-brand-magenta">
                <User className="h-4 w-4 shrink-0 text-light-on-surface-variant" />
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Ayesha Khan"
                  className="w-full bg-transparent text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none"
                />
              </div>
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-light-on-surface">Email Address</span>
            <div className="flex items-center gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 focus-within:border-brand-magenta">
              <Mail className="h-4 w-4 shrink-0 text-light-on-surface-variant" />
              <input
                type="email"
                required
                disabled={mode === 'admin_setup'}
                value={mode === 'admin_setup' ? BRAND_CONFIG.adminEmail : email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-transparent text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none disabled:opacity-75"
              />
            </div>
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-light-on-surface">
              {mode === 'admin_setup' ? 'Admin Password (min 8 chars)' : 'Password'}
            </span>
            <div className="flex items-center gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 focus-within:border-brand-magenta">
              <Lock className="h-4 w-4 shrink-0 text-light-on-surface-variant" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'admin_setup' ? 8 : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'login' ? 'Enter password' : 'Create a password'}
                className="w-full bg-transparent text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="shrink-0 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {mode === 'login' &&
              email.trim().toLowerCase() === BRAND_CONFIG.adminEmail.toLowerCase() && (
                <p className="pt-0.5 text-[11px] leading-snug text-brand-magenta">
                  {adminUsesEnvSecret
                    ? 'Admin login uses the ADMIN_PASSWORD from Settings → Secrets (not your Gmail password).'
                    : adminConfigured
                    ? 'Use the admin password set during first-time setup.'
                    : 'Admin password is not set yet — click First-Time Admin Setup below.'}
                </p>
              )}
          </label>

          <button
            type="submit"
            disabled={signingIn}
            className="mt-1 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-magenta px-4 py-2.5 text-sm font-bold text-on-brand-magenta shadow-md transition-colors hover:bg-brand-strong disabled:opacity-60 cursor-pointer"
          >
            {signingIn && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Save Admin Password'}
            </span>
          </button>
        </form>

        {!adminConfigured && mode !== 'admin_setup' && (
          <button
            type="button"
            onClick={() => switchMode('admin_setup')}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl border border-brand-magenta/30 bg-light-secondary-container/60 py-2 text-xs font-bold text-brand-magenta hover:bg-light-secondary-container cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>First-Time Admin Setup ({BRAND_CONFIG.adminEmail})</span>
          </button>
        )}
      </div>
    </div>
  );
}
