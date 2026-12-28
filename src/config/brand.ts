/**
 * Central brand configuration — white-label ready.
 *
 * A buyer rebrands the whole app without touching component code:
 * set the VITE_BRAND_* variables in .env (see .env.example) and rebuild,
 * or edit the defaults below. Market-specific values (city, support
 * contact, free-delivery threshold) come from src/config/markets.ts.
 */
import { ACTIVE_MARKET } from './markets';

const env = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

export const BRAND_CONFIG = {
  name: env.VITE_BRAND_NAME || 'ZaikaDrop',
  tagline: env.VITE_BRAND_TAGLINE || 'Food, Fresh Groceries & Medicines Delivered',
  /** Logo shown in navbar/footer/login; replace public/logo.svg or point elsewhere. */
  logoUrl: env.VITE_BRAND_LOGO_URL || '/logo.svg',
  /**
   * Optional brand colors (hex). When set, they override the theme's
   * brand palette at startup (see applyBrandColors, called in main.tsx).
   * Leave unset to keep the default deep-green palette + theme picker.
   */
  colors: {
    primary: env.VITE_BRAND_COLOR_PRIMARY || '',
    strong: env.VITE_BRAND_COLOR_STRONG || '',
    deep: env.VITE_BRAND_COLOR_DEEP || '',
  },
  defaultCity: ACTIVE_MARKET.defaultCity,
  adminEmail: env.VITE_ADMIN_EMAIL || 'rabiazafar.web@gmail.com',
  defaultCommissionRate: 15,
  supportPhone: env.VITE_SUPPORT_PHONE || ACTIVE_MARKET.supportPhone,
  supportEmail: env.VITE_SUPPORT_EMAIL || ACTIVE_MARKET.supportEmail,
  welcomePromo: 'WELCOME20',
  freeDeliveryThreshold: ACTIVE_MARKET.freeDeliveryThreshold,
};

/** Apply env-provided brand colors as CSS variables (no-op when unset). */
export function applyBrandColors(): void {
  if (typeof document === 'undefined') return;
  const { primary, strong, deep } = BRAND_CONFIG.colors;
  const root = document.documentElement;
  if (primary) {
    root.style.setProperty('--color-brand-magenta', primary);
    root.style.setProperty('--color-light-primary', primary);
    root.style.setProperty('--color-light-primary-container', primary);
  }
  if (strong) root.style.setProperty('--color-brand-strong', strong);
  if (deep) root.style.setProperty('--color-brand-deep', deep);
}
