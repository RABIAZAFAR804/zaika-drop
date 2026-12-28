import { useEffect, useRef, useState } from 'react';
import {
  Flame,
  LogIn,
  LogOut,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { ACTIVE_MARKET } from '../config/markets';
import { ACTIVE_LANGUAGE, LANGUAGES, setLanguage, t, type LanguageCode } from '../i18n/strings';
import { useAuth } from '../contexts/AuthContext';
import { Screen } from '../types/app';
import { ThemePicker } from './ThemePicker';

interface TopNavbarProps {
  screen: Screen;
  isAdmin: boolean;
  cartCount: number;
  activeOrderCount: number;
  onNavigate: (screen: Screen) => void;
  onJumpHotDeals: () => void;
  onOpenCart: () => void;
  onOpenLogin: () => void;
}

export function TopNavbar({
  screen,
  isAdmin,
  cartCount,
  activeOrderCount,
  onNavigate,
  onJumpHotDeals,
  onOpenCart,
  onOpenLogin,
}: TopNavbarProps) {
  const { user, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!profileOpen) return;
    const handleClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [profileOpen]);

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-light-outline-variant/80 bg-light-surface/85 shadow-md shadow-black/[0.04] backdrop-blur-xl dark:bg-light-surface/80 dark:shadow-black/25'
          : 'border-b border-white/40 bg-light-surface/50 backdrop-blur-xl dark:border-white/10 dark:bg-light-surface/45'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-4 md:gap-6 md:px-6">
        {/* Left: Brand Logo */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap font-display text-lg font-extrabold tracking-tight text-brand-magenta transition-opacity hover:opacity-85 sm:text-xl cursor-pointer"
        >
          <img
            src={BRAND_CONFIG.logoUrl}
            alt={`${BRAND_CONFIG.name} logo`}
            className="h-9 w-9 rounded-xl object-cover shadow-sm ring-1 ring-white/25"
          />
          <span className="flex flex-col text-left leading-none">
            <span>{BRAND_CONFIG.name}</span>
            <span className="hidden text-[10px] font-semibold tracking-wide text-light-on-surface-variant sm:block">
              {ACTIVE_MARKET.defaultCity} · {t('foodGroceryCare')}
            </span>
          </span>
        </button>

        {/* Right: Glassy Shortcuts + Theme + Profile + Cart Pill */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <nav aria-label="Primary shortcuts" className="hidden items-center gap-1 lg:flex">
            <button
              type="button"
              onClick={onJumpHotDeals}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold text-light-on-surface/90 transition-all hover:bg-light-surface/80 hover:text-brand-magenta cursor-pointer"
            >
              <Flame className="h-4 w-4 text-amber-500" />
              <span>{t('hotDeals')}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-all cursor-pointer ${
                screen === 'tracking'
                  ? 'bg-light-secondary-container/90 text-brand-magenta shadow-xs'
                  : 'text-light-on-surface/90 hover:bg-light-surface/80 hover:text-brand-magenta'
              }`}
            >
              <ReceiptText className="h-4 w-4" />
              <span>{t('myOrders')}</span>
              {activeOrderCount > 0 && (
                <span className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-brand-magenta px-1.5 py-0.5 text-[10px] font-bold text-on-brand-magenta tabular-nums">
                  {activeOrderCount}
                </span>
              )}
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-all cursor-pointer ${
                  screen === 'admin'
                    ? 'border-brand-magenta bg-brand-magenta text-on-brand-magenta shadow-xs'
                    : 'border-brand-magenta/30 bg-light-secondary-container/70 text-brand-magenta hover:bg-light-secondary-container'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{t('adminPanel')}</span>
              </button>
            )}
          </nav>

          <select
            aria-label="Language"
            value={ACTIVE_LANGUAGE}
            onChange={(e) => setLanguage(e.target.value as LanguageCode)}
            className="h-9 shrink-0 rounded-full border border-light-outline-variant/80 bg-light-surface/75 px-2 text-xs font-semibold text-light-on-surface cursor-pointer"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>

          <ThemePicker />

          {user ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-label="Profile menu"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-light-outline-variant/80 bg-light-surface/75 pl-1 pr-2 text-xs font-semibold text-light-on-surface backdrop-blur-md transition-colors hover:border-brand-magenta sm:pr-3 cursor-pointer"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-light-secondary-container text-xs font-bold text-brand-magenta">
                  {user.displayName?.charAt(0).toUpperCase() || <User className="h-3.5 w-3.5" />}
                </span>
                <span className="hidden max-w-[90px] truncate sm:inline">
                  {user.displayName?.split(' ')[0] || 'Profile'}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 top-11 z-50 w-60 rounded-2xl border border-light-outline-variant bg-light-surface/95 p-2 shadow-xl backdrop-blur-xl">
                  <div className="border-b border-light-outline-variant px-2.5 pb-2.5 pt-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-bold text-light-on-surface">
                        {user.displayName || `${BRAND_CONFIG.name} Member`}
                      </p>
                      {isAdmin && (
                        <span className="shrink-0 rounded-full bg-brand-magenta px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-on-brand-magenta">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-light-on-surface-variant">{user.email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('tracking');
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                  >
                    <ReceiptText className="h-4 w-4 text-light-on-surface-variant" />
                    My Orders
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onNavigate('admin');
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-brand-magenta hover:bg-light-secondary-container/70 cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" />
                      Admin Panel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('partner');
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-medium text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                  >
                    <Store className="h-4 w-4 text-light-on-surface-variant" />
                    Register a Store
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      void logout();
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-sm font-semibold text-light-error hover:bg-light-error-container cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              aria-label="Sign in"
              className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-brand-magenta/35 bg-light-secondary-container/80 px-3.5 text-xs font-bold text-brand-magenta backdrop-blur-md transition-all hover:bg-brand-magenta hover:text-on-brand-magenta sm:px-4 sm:text-sm cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>{t('signIn')}</span>
            </button>
          )}

          {/* Prominent Dark Green Cart (0) Pill */}
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-magenta px-3.5 text-sm font-semibold text-on-brand-magenta shadow-md shadow-brand-magenta/20 transition-all hover:bg-brand-strong sm:gap-2 sm:px-4 cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" strokeWidth={2.3} />
            <span className="tabular-nums">{t('cart')} ({cartCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}
