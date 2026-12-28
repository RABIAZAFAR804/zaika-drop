import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  Star,
  Store,
  User,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { ACTIVE_MARKET } from '../config/markets';
import { t } from '../i18n/strings';
import { useAuth } from '../contexts/AuthContext';
import { IMAGES } from '../data/seed';
import { ThemePicker } from './ThemePicker';

interface LandingLoginProps {
  onContinueAsGuest: () => void;
}

type AuthMode = 'login' | 'signup' | 'admin_setup';

const BACKDROP_SLIDES = [
  { image: IMAGES.biryani, label: 'Al-Rehmat Dum Biryani', city: ACTIVE_MARKET.defaultCity },
  { image: IMAGES.grocery, label: 'Daily Grocery Essentials', city: ACTIVE_MARKET.defaultCity },
  { image: IMAGES.burger, label: 'Crispy Zinger Combo', city: ACTIVE_MARKET.defaultCity },
  { image: IMAGES.produce, label: 'Farm Fresh Fruits & Veg', city: ACTIVE_MARKET.defaultCity },
  { image: IMAGES.pizza, label: 'Wood-Fired Tikka Pizza', city: ACTIVE_MARKET.defaultCity },
];

export function LandingLogin({ onContinueAsGuest }: LandingLoginProps) {
  const {
    loginWithEmail,
    signUpWithEmail,
    setupAdminPassword,
    adminConfigured,
    adminUsesEnvSecret,
    signingIn,
    authError,
    clearAuthError,
  } = useAuth();

  const [slideIndex, setSlideIndex] = useState(0);
  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % BACKDROP_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, []);

  const currentSlide = BACKDROP_SLIDES[slideIndex];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'login') {
      await loginWithEmail(email, password);
    } else if (mode === 'signup') {
      await signUpWithEmail(displayName, email, password);
    } else {
      await setupAdminPassword(password, displayName || 'ZaikaDrop Admin');
    }
  };

  const switchMode = (next: AuthMode) => {
    clearAuthError();
    setMode(next);
    if (next === 'admin_setup') {
      setEmail(BRAND_CONFIG.adminEmail);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#0a140f] text-white">
      {/* Animated Food & Grocery Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {BACKDROP_SLIDES.map((slide, idx) => (
          <img
            key={slide.label}
            src={slide.image}
            alt={slide.label}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 animate-ken-burns ${
              idx === slideIndex ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-br from-[#071a10]/92 via-[#0c1d14]/72 to-[#07120d]/90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_24%_28%,color-mix(in_srgb,var(--color-brand-magenta)_32%,transparent),transparent_55%)] animate-pulse-soft" />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <img
            src={BRAND_CONFIG.logoUrl}
            alt={`${BRAND_CONFIG.name} logo`}
            className="h-10 w-10 rounded-xl object-cover shadow-lg ring-1 ring-white/25"
          />
          <div className="leading-none">
            <span className="font-display text-2xl font-extrabold tracking-tight text-white">
              {BRAND_CONFIG.name}
            </span>
            <p className="text-[11px] font-medium text-white/75">{BRAND_CONFIG.tagline}</p>
          </div>
        </div>

        <ThemePicker variant="overlay" />
      </header>

      {/* Main Split Hero + Sign-In Card */}
      <main className="relative z-10 mx-auto grid w-full max-w-7xl flex-1 grid-cols-1 items-center gap-10 px-4 pb-12 pt-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-8">
        <section className="animate-fade-up space-y-6 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            <span>{t('servingAcross')} {ACTIVE_MARKET.defaultCity}</span>
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Fresh food, groceries
            <span className="mt-1 block text-emerald-300">&amp; care at your door.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Order biryani, fast food, fresh fruits, daily pantry essentials, sweets, and medicines
            in {ACTIVE_MARKET.currencyCode} with live tracking and{' '}
            {ACTIVE_MARKET.paymentMethods.map((m) => m.label).join(', ')} checkout.
          </p>

          <div className="grid max-w-xl grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
              <Clock className="mb-1.5 h-5 w-5 text-emerald-300" />
              <p className="text-sm font-bold text-white">20–30 min</p>
              <p className="text-xs text-white/75">Local express delivery</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
              <Star className="mb-1.5 h-5 w-5 text-amber-300" />
              <p className="text-sm font-bold text-white">WELCOME20</p>
              <p className="text-xs text-white/75">Flat 20% off online</p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
              <Store className="mb-1.5 h-5 w-5 text-emerald-300" />
              <p className="text-sm font-bold text-white">All-in-One</p>
              <p className="text-xs text-white/75">Food, mart &amp; pharmacy</p>
            </div>
          </div>

          <div className="hidden items-center gap-4 pt-3 lg:flex">
            <div className="animate-float-slow flex items-center gap-3 rounded-2xl border border-white/15 bg-black/45 p-2.5 pr-4 backdrop-blur-md">
              <img
                src={currentSlide.image}
                alt={currentSlide.label}
                className="h-12 w-12 rounded-xl object-cover"
              />
              <div>
                <p className="text-xs font-bold text-white">{currentSlide.label}</p>
                <p className="text-[11px] text-white/70">Trending in {currentSlide.city}</p>
              </div>
            </div>

            <div className="animate-float-delayed flex items-center gap-2 rounded-2xl border border-white/15 bg-black/45 px-3.5 py-2.5 backdrop-blur-md">
              <img
                src={IMAGES.pharmacy}
                alt="24/7 Pharmacy Essentials"
                className="h-10 w-10 rounded-xl object-cover"
              />
              <div>
                <p className="text-xs font-bold text-white">24/7 Pharmacy</p>
                <p className="text-[11px] text-emerald-300">Express Care Delivery</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            {BACKDROP_SLIDES.map((s, idx) => (
              <button
                key={s.label}
                type="button"
                aria-label={`Show ${s.label}`}
                onClick={() => setSlideIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === slideIndex ? 'w-8 bg-emerald-400' : 'w-2 bg-white/40 hover:bg-white/70'
                }`}
              />
            ))}
          </div>
        </section>

        <section className="animate-fade-up-delay lg:col-span-5">
          <div className="mx-auto w-full max-w-md rounded-3xl border border-light-outline-variant bg-light-surface/95 p-6 text-light-on-surface shadow-2xl backdrop-blur-xl sm:p-7">
            <div className="mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container px-3 py-1 text-xs font-bold text-brand-magenta">
                <ShieldCheck className="h-3.5 w-3.5" />
                Welcome to {BRAND_CONFIG.name}
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-light-on-surface">
                {mode === 'login'
                  ? 'Sign in to order'
                  : mode === 'signup'
                  ? 'Create your account'
                  : 'Set up admin access'}
              </h2>
              <p className="mt-1 text-xs text-light-on-surface-variant sm:text-sm">
                {mode === 'admin_setup'
                  ? `Choose your admin password once for ${BRAND_CONFIG.adminEmail}.`
                  : 'Fast email sign-in with zero popups or domain errors.'}
              </p>
            </div>

            {/* Mode Toggle */}
            <div className="mb-4 grid grid-cols-2 gap-1 rounded-full border border-light-outline-variant bg-light-surface-container p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-full py-2 text-xs font-bold transition-colors cursor-pointer ${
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
                className={`rounded-full py-2 text-xs font-bold transition-colors cursor-pointer ${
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
                className="mb-4 flex items-start gap-2.5 rounded-2xl border border-light-error/30 bg-light-error-container p-3 text-xs font-medium text-light-on-error-container"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-light-error" />
                <div className="flex-1 space-y-1">
                  <p>{authError}</p>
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
                  <span className="text-xs font-semibold text-light-on-surface">{t('fullName')}</span>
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
                <span className="text-xs font-semibold text-light-on-surface">{t('emailAddress')}</span>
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
                  {mode === 'admin_setup' ? 'Create Admin Password (min 8 chars)' : 'Password'}
                </span>
                <div className="flex items-center gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 focus-within:border-brand-magenta">
                  <Lock className="h-4 w-4 shrink-0 text-light-on-surface-variant" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'admin_setup' ? 8 : 6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? 'Enter password' : 'Create a strong password'}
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
                        ? 'Use the admin password you created during first-time setup (not your Gmail password).'
                        : 'Admin password is not set yet — use First-Time Admin Setup below.'}
                    </p>
                  )}
                {mode === 'login' &&
                  email.trim().toLowerCase() !== BRAND_CONFIG.adminEmail.toLowerCase() && (
                    <p className="pt-0.5 text-[11px] text-light-on-surface-variant">
                      New customer? Switch to{' '}
                      <button
                        type="button"
                        onClick={() => switchMode('signup')}
                        className="font-bold text-brand-magenta underline cursor-pointer"
                      >
                        Create Account
                      </button>{' '}
                      first.
                    </p>
                  )}
              </label>

              <button
                type="submit"
                disabled={signingIn}
                className="mt-1 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-magenta px-4 py-3 text-sm font-bold text-on-brand-magenta shadow-md transition-colors hover:bg-brand-strong disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Please wait...</span>
                  </>
                ) : (
                  <span>
                    {mode === 'login'
                      ? 'Sign In'
                      : mode === 'signup'
                      ? 'Create Account & Continue'
                      : 'Save Admin Password & Enter'}
                  </span>
                )}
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

            <div className="my-4 flex items-center gap-3 text-xs text-light-on-surface-variant">
              <span className="h-px flex-1 bg-light-outline-variant" />
              <span>or explore right away</span>
              <span className="h-px flex-1 bg-light-outline-variant" />
            </div>

            <button
              type="button"
              onClick={onContinueAsGuest}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-light-outline-variant bg-light-surface px-4 py-2.5 text-sm font-bold text-light-on-surface shadow-xs transition-colors hover:border-brand-magenta hover:text-brand-magenta cursor-pointer"
            >
              <span>Browse {BRAND_CONFIG.name} as Guest</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="mt-4 text-center text-[11px] leading-relaxed text-light-on-surface-variant">
              Pay seamlessly via {ACTIVE_MARKET.paymentMethods.map((m) => m.label).join(', ')}.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
