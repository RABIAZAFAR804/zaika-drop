/**
 * i18n foundation (Phase 1): key UI labels in English, Urdu and Arabic.
 *
 * Language resolution: localStorage `zaikadrop-language` >
 * VITE_LANGUAGE > the active market's defaultLanguage > 'en'.
 * Urdu/Arabic set <html dir="rtl"> via applyDocumentLanguage().
 *
 * Only prominent labels are translated so far; add keys here and call
 * t('key') in components to extend coverage (Phase 2).
 */
import { ACTIVE_MARKET, type LanguageCode } from '../config/markets';

export type { LanguageCode };

const en = {
  hotDeals: 'Hot Deals',
  myOrders: 'My Orders',
  adminPanel: 'Admin Panel',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  cart: 'Cart',
  registerStore: 'Register a Store',
  foodGroceryCare: 'Food · Grocery · Care',
  checkout: 'Checkout',
  placeOrder: 'Place Order',
  subtotal: 'Subtotal',
  deliveryFee: 'Delivery Fee',
  discount: 'Discount',
  total: 'Total',
  free: 'Free',
  searchPlaceholder: 'Search restaurants, dishes, groceries…',
  home: 'Home',
  orders: 'Orders',
  partner: 'Partner',
  admin: 'Admin',
} as const;

export type StringKey = keyof typeof en;

const ur: Record<StringKey, string> = {
  hotDeals: 'گرم ڈیلز',
  myOrders: 'میرے آرڈرز',
  adminPanel: 'ایڈمن پینل',
  signIn: 'سائن ان',
  signOut: 'سائن آؤٹ',
  cart: 'ٹوکری',
  registerStore: 'دکان رجسٹر کریں',
  foodGroceryCare: 'کھانا · گروسری · دیکھ بھال',
  checkout: 'چیک آؤٹ',
  placeOrder: 'آرڈر کریں',
  subtotal: 'ذیلی مجموعہ',
  deliveryFee: 'ڈیلیوری فیس',
  discount: 'رعایت',
  total: 'کل',
  free: 'مفت',
  searchPlaceholder: 'ریسٹورنٹ، کھانے، گروسری تلاش کریں…',
  home: 'ہوم',
  orders: 'آرڈرز',
  partner: 'پارٹنر',
  admin: 'ایڈمن',
};

const ar: Record<StringKey, string> = {
  hotDeals: 'عروض ساخنة',
  myOrders: 'طلباتي',
  adminPanel: 'لوحة الإدارة',
  signIn: 'تسجيل الدخول',
  signOut: 'تسجيل الخروج',
  cart: 'السلة',
  registerStore: 'سجّل متجرك',
  foodGroceryCare: 'طعام · بقالة · عناية',
  checkout: 'الدفع',
  placeOrder: 'تأكيد الطلب',
  subtotal: 'المجموع الفرعي',
  deliveryFee: 'رسوم التوصيل',
  discount: 'الخصم',
  total: 'الإجمالي',
  free: 'مجاني',
  searchPlaceholder: 'ابحث عن مطاعم وأطباق وبقالة…',
  home: 'الرئيسية',
  orders: 'الطلبات',
  partner: 'الشريك',
  admin: 'الإدارة',
};

export const STRINGS: Record<LanguageCode, Record<StringKey, string>> = { en, ur, ar };
export const LANGUAGES: { code: LanguageCode; label: string; rtl: boolean }[] = [
  { code: 'en', label: 'English', rtl: false },
  { code: 'ur', label: 'اردو', rtl: true },
  { code: 'ar', label: 'العربية', rtl: true },
];

function isLanguage(value: string | null | undefined): value is LanguageCode {
  return value === 'en' || value === 'ur' || value === 'ar';
}

export function resolveLanguage(): LanguageCode {
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem('zaikadrop-language');
      if (isLanguage(stored)) return stored;
    } catch {
      /* storage unavailable */
    }
  }
  const fromEnv = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_LANGUAGE;
  if (isLanguage(fromEnv)) return fromEnv;
  return ACTIVE_MARKET.defaultLanguage;
}

export const ACTIVE_LANGUAGE: LanguageCode = resolveLanguage();

export function t(key: StringKey): string {
  return STRINGS[ACTIVE_LANGUAGE][key] ?? STRINGS.en[key] ?? key;
}

/** Persist a language choice and reload so every label re-renders. */
export function setLanguage(code: LanguageCode): void {
  try {
    window.localStorage.setItem('zaikadrop-language', code);
  } catch {
    /* storage unavailable */
  }
  window.location.reload();
}

/** Set <html lang/dir> for the active language (RTL for Urdu/Arabic). */
export function applyDocumentLanguage(): void {
  if (typeof document === 'undefined') return;
  const meta = LANGUAGES.find((l) => l.code === ACTIVE_LANGUAGE);
  document.documentElement.lang = ACTIVE_LANGUAGE;
  document.documentElement.dir = meta?.rtl ? 'rtl' : 'ltr';
}
