import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Loader2,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { useAuth } from '../contexts/AuthContext';
import { IMAGES } from '../data/seed';
import { ThemePicker } from './ThemePicker';

interface LandingLoginProps {
  onContinueAsGuest: () => void;
}

const BACKDROP_SLIDES = [
  { image: IMAGES.biryani, label: 'Al-Rehmat Dum Biryani', city: 'Vehari' },
  { image: IMAGES.grocery, label: 'Daily Grocery Essentials', city: 'Vehari' },
  { image: IMAGES.burger, label: 'Crispy Zinger Combo', city: 'Vehari' },
  { image: IMAGES.produce, label: 'Farm Fresh Fruits & Veg', city: 'Vehari' },
  { image: IMAGES.pizza, label: 'Wood-Fired Tikka Pizza', city: 'Vehari' },
];

function GoogleIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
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

export function LandingLogin({ onContinueAsGuest }: LandingLoginProps) {
  const { signInWithGoogle, signingIn, authError, clearAuthError } = useAuth();
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % BACKDROP_SLIDES.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, []);

  const currentSlide = BACKDROP_SLIDES[slideIndex];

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
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-magenta text-on-brand-magenta shadow-lg">
            <ShoppingBag className="h-5 w-5" strokeWidth={2.4} />
          </span>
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
            <span>Serving Across Vehari</span>
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Fresh food, groceries
            <span className="mt-1 block text-emerald-300">&amp; care at your door.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
            Order biryani, fast food, fresh fruits, daily pantry essentials, sweets, and medicines
            in PKR with live tracking and instant COD, JazzCash, EasyPaisa, or Raast checkout.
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
          <div className="mx-auto w-full max-w-md rounded-3xl border border-light-outline-variant bg-light-surface/95 p-6 text-light-on-surface shadow-2xl backdrop-blur-xl sm:p-8">
            <div className="mb-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-light-secondary-container px-3 py-1 text-xs font-bold text-brand-magenta">
                <ShieldCheck className="h-3.5 w-3.5" />
                Welcome to {BRAND_CONFIG.name}
              </span>
              <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-light-on-surface sm:text-3xl">
                Sign in to order
              </h2>
              <p className="mt-1.5 text-sm text-light-on-surface-variant">
                Continue with Google to sync your saved addresses, past orders, and partner stores.
              </p>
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

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle()}
              className="flex min-h-[50px] w-full items-center justify-center gap-3 rounded-2xl border border-light-outline-variant bg-light-surface px-4 py-3 text-sm font-bold text-light-on-surface shadow-sm transition-all hover:border-brand-magenta hover:bg-light-surface-container disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
            >
              {signingIn ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin text-brand-magenta" />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </>
              )}
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-light-on-surface-variant">
              <span className="h-px flex-1 bg-light-outline-variant" />
              <span>or explore right away</span>
              <span className="h-px flex-1 bg-light-outline-variant" />
            </div>

            <button
              type="button"
              onClick={onContinueAsGuest}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-brand-magenta px-4 py-3 text-sm font-bold text-on-brand-magenta shadow-md transition-colors hover:bg-brand-strong cursor-pointer"
            >
              <span>Browse {BRAND_CONFIG.name} as Guest</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <p className="mt-5 text-center text-[11px] leading-relaxed text-light-on-surface-variant">
              Pay seamlessly via Cash on Delivery, JazzCash, EasyPaisa, or Raast.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
