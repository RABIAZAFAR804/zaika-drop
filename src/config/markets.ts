/**
 * Market (country) configuration — the white-label core.
 *
 * One deployment serves one market (one city/country). Any city in any
 * country works without code changes: set the VITE_COUNTRY_CODE /
 * VITE_CITY / VITE_CURRENCY ... overrides in .env (see .env.example and
 * docs/SELLING.md for Toronto/Sydney/Doha examples). The presets below
 * (PK/AE/SA/GB/US) are just shortcuts; overrides also apply on top of a
 * preset, e.g. `VITE_MARKET=PK` + `VITE_CITY=Multan`. With no env set the
 * default is PK/Vehari, so the original ZaikaDrop behaviour is unchanged.
 * For demos you can also open the app with `?market=GB` (preset only,
 * env overrides are ignored for that demo switch).
 *
 * Prices in the catalog are stored as plain numbers in the market's
 * currency, so a buyer seeds their own catalog with local prices.
 */

/** Preset shortcut codes. Any other ISO country code works via env. */
export type MarketCode = 'PK' | 'AE' | 'SA' | 'GB' | 'US';
export type LanguageCode = 'en' | 'ur' | 'ar';

export interface MarketPaymentMethod {
  /** Stored on the order, e.g. 'Cash on Delivery'. */
  id: string;
  label: string;
  hint: string;
  /** True when a real gateway integration is still required (Phase 2). */
  requiresGateway?: boolean;
}

export interface MarketConfig {
  /** ISO 3166-1 alpha-2 country code, e.g. 'PK', 'CA', 'AU'. */
  code: string;
  countryName: string;
  currencyCode: string; // ISO 4217, e.g. 'PKR'
  currencySymbol: string; // display symbol, e.g. 'Rs.'
  locale: string; // BCP 47, drives Intl.NumberFormat
  phoneDialCode: string; // e.g. '+92'
  defaultCity: string;
  cities: string[];
  timezone: string; // IANA
  taxRatePercent: number;
  taxLabel: string; // 'GST' | 'VAT' | 'Sales Tax'
  /** Default delivery fee in local currency; stores can override. */
  deliveryFee: number;
  /** Subtotal at/above which delivery is free, in local currency. */
  freeDeliveryThreshold: number;
  defaultLanguage: LanguageCode;
  paymentMethods: MarketPaymentMethod[];
  supportPhone: string;
  supportEmail: string;
}

const COD: MarketPaymentMethod = {
  id: 'Cash on Delivery',
  label: 'Cash on Delivery (COD)',
  hint: 'Pay rider at your doorstep',
};
const CARD: MarketPaymentMethod = {
  id: 'Card',
  label: 'Debit / Credit Card',
  hint: 'Card checkout via Stripe (store owner adds Stripe keys to enable)',
  requiresGateway: true,
};

export const MARKETS: Record<MarketCode, MarketConfig> = {
  PK: {
    code: 'PK',
    countryName: 'Pakistan',
    currencyCode: 'PKR',
    currencySymbol: 'Rs.',
    locale: 'en-PK',
    phoneDialCode: '+92',
    defaultCity: 'Vehari',
    cities: ['Vehari'],
    timezone: 'Asia/Karachi',
    taxRatePercent: 0,
    taxLabel: 'GST',
    deliveryFee: 100,
    freeDeliveryThreshold: 500,
    defaultLanguage: 'en',
    paymentMethods: [
      COD,
      { id: 'JazzCash', label: 'JazzCash', hint: 'Instant mobile wallet checkout' },
      { id: 'EasyPaisa', label: 'EasyPaisa', hint: 'Pay via EasyPaisa app or account' },
      { id: 'Raast', label: 'Raast', hint: 'Instant zero-fee bank transfer via Raast ID' },
      CARD,
    ],
    supportPhone: '+92 300 412 8890',
    supportEmail: 'help@zaikadrop.pk',
  },
  AE: {
    code: 'AE',
    countryName: 'United Arab Emirates',
    currencyCode: 'AED',
    currencySymbol: 'AED',
    locale: 'en-AE',
    phoneDialCode: '+971',
    defaultCity: 'Dubai',
    cities: ['Dubai', 'Abu Dhabi', 'Sharjah'],
    timezone: 'Asia/Dubai',
    taxRatePercent: 5,
    taxLabel: 'VAT',
    deliveryFee: 10,
    freeDeliveryThreshold: 75,
    defaultLanguage: 'en',
    paymentMethods: [COD, CARD, { id: 'Apple Pay', label: 'Apple Pay', hint: 'Apple Pay checkout (gateway required)', requiresGateway: true }],
    supportPhone: '+971 50 000 0000',
    supportEmail: 'help@example.ae',
  },
  SA: {
    code: 'SA',
    countryName: 'Saudi Arabia',
    currencyCode: 'SAR',
    currencySymbol: 'SAR',
    locale: 'en-SA',
    phoneDialCode: '+966',
    defaultCity: 'Riyadh',
    cities: ['Riyadh', 'Jeddah', 'Dammam'],
    timezone: 'Asia/Riyadh',
    taxRatePercent: 15,
    taxLabel: 'VAT',
    deliveryFee: 15,
    freeDeliveryThreshold: 100,
    defaultLanguage: 'ar',
    paymentMethods: [COD, CARD, { id: 'Mada', label: 'mada', hint: 'mada card checkout (gateway required)', requiresGateway: true }],
    supportPhone: '+966 50 000 0000',
    supportEmail: 'help@example.sa',
  },
  GB: {
    code: 'GB',
    countryName: 'United Kingdom',
    currencyCode: 'GBP',
    currencySymbol: '£',
    locale: 'en-GB',
    phoneDialCode: '+44',
    defaultCity: 'London',
    cities: ['London', 'Manchester', 'Birmingham'],
    timezone: 'Europe/London',
    taxRatePercent: 20,
    taxLabel: 'VAT',
    deliveryFee: 2.99,
    freeDeliveryThreshold: 25,
    defaultLanguage: 'en',
    paymentMethods: [CARD, { id: 'Apple Pay', label: 'Apple Pay', hint: 'Apple Pay checkout (gateway required)', requiresGateway: true }, COD],
    supportPhone: '+44 20 0000 0000',
    supportEmail: 'help@example.co.uk',
  },
  US: {
    code: 'US',
    countryName: 'United States',
    currencyCode: 'USD',
    currencySymbol: '$',
    locale: 'en-US',
    phoneDialCode: '+1',
    defaultCity: 'New York',
    cities: ['New York', 'Chicago', 'Houston'],
    timezone: 'America/New_York',
    taxRatePercent: 0,
    taxLabel: 'Sales Tax',
    deliveryFee: 3.99,
    freeDeliveryThreshold: 35,
    defaultLanguage: 'en',
    paymentMethods: [CARD, { id: 'Apple Pay', label: 'Apple Pay', hint: 'Apple Pay checkout (gateway required)', requiresGateway: true }, COD],
    supportPhone: '+1 555 000 0000',
    supportEmail: 'help@example.com',
  },
};

function isMarketCode(value: string | null | undefined): value is MarketCode {
  return !!value && value.toUpperCase() in MARKETS;
}

type Env = Record<string, string | undefined>;
const ENV: Env = (import.meta as { env?: Env }).env ?? {};
const envVal = (key: string): string => (ENV[key] ?? '').trim();
const envNum = (key: string, fallback: number): number => {
  const n = Number(envVal(key));
  return envVal(key) && Number.isFinite(n) && n >= 0 ? n : fallback;
};

/** Country display name via Intl, e.g. 'CA' -> 'Canada'. Never throws. */
export function countryNameFor(code: string, locale = 'en'): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'region' }).of(code.toUpperCase()) ?? code.toUpperCase();
  } catch {
    return code.toUpperCase();
  }
}

/** Currency display name via Intl, e.g. 'CAD' -> 'Canadian Dollar'. */
export function currencyNameFor(currencyCode: string, locale = 'en'): string {
  try {
    return new Intl.DisplayNames([locale], { type: 'currency' }).of(currencyCode.toUpperCase()) ?? currencyCode.toUpperCase();
  } catch {
    return currencyCode.toUpperCase();
  }
}

/** Currency symbol via Intl, e.g. ('CAD','en-CA') -> '$'. Falls back to code. */
export function currencySymbolFor(currencyCode: string, locale = 'en'): string {
  try {
    const parts = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode.toUpperCase(),
    }).formatToParts(0);
    return parts.find((part) => part.type === 'currency')?.value ?? currencyCode.toUpperCase();
  } catch {
    return currencyCode.toUpperCase();
  }
}

/**
 * Sensible defaults for common buyer countries so a custom market needs
 * only VITE_COUNTRY_CODE + VITE_CITY. Anything not listed still works:
 * currency falls back to USD and dial code to '' until the buyer sets
 * VITE_CURRENCY / VITE_DIAL_CODE (docs tell them to).
 */
const COUNTRY_DEFAULTS: Record<string, { currency: string; dial: string; timezone: string; taxLabel?: string }> = {
  CA: { currency: 'CAD', dial: '+1', timezone: 'America/Toronto', taxLabel: 'HST/GST' },
  AU: { currency: 'AUD', dial: '+61', timezone: 'Australia/Sydney', taxLabel: 'GST' },
  NZ: { currency: 'NZD', dial: '+64', timezone: 'Pacific/Auckland', taxLabel: 'GST' },
  QA: { currency: 'QAR', dial: '+974', timezone: 'Asia/Qatar', taxLabel: 'VAT' },
  KW: { currency: 'KWD', dial: '+965', timezone: 'Asia/Kuwait', taxLabel: 'VAT' },
  BH: { currency: 'BHD', dial: '+973', timezone: 'Asia/Bahrain', taxLabel: 'VAT' },
  OM: { currency: 'OMR', dial: '+968', timezone: 'Asia/Muscat', taxLabel: 'VAT' },
  IN: { currency: 'INR', dial: '+91', timezone: 'Asia/Kolkata', taxLabel: 'GST' },
  BD: { currency: 'BDT', dial: '+880', timezone: 'Asia/Dhaka', taxLabel: 'VAT' },
  LK: { currency: 'LKR', dial: '+94', timezone: 'Asia/Colombo', taxLabel: 'VAT' },
  NP: { currency: 'NPR', dial: '+977', timezone: 'Asia/Kathmandu', taxLabel: 'VAT' },
  DE: { currency: 'EUR', dial: '+49', timezone: 'Europe/Berlin', taxLabel: 'VAT' },
  FR: { currency: 'EUR', dial: '+33', timezone: 'Europe/Paris', taxLabel: 'VAT' },
  ES: { currency: 'EUR', dial: '+34', timezone: 'Europe/Madrid', taxLabel: 'VAT' },
  IT: { currency: 'EUR', dial: '+39', timezone: 'Europe/Rome', taxLabel: 'VAT' },
  NL: { currency: 'EUR', dial: '+31', timezone: 'Europe/Amsterdam', taxLabel: 'VAT' },
  IE: { currency: 'EUR', dial: '+353', timezone: 'Europe/Dublin', taxLabel: 'VAT' },
  TR: { currency: 'TRY', dial: '+90', timezone: 'Europe/Istanbul', taxLabel: 'VAT' },
  EG: { currency: 'EGP', dial: '+20', timezone: 'Africa/Cairo', taxLabel: 'VAT' },
  NG: { currency: 'NGN', dial: '+234', timezone: 'Africa/Lagos', taxLabel: 'VAT' },
  KE: { currency: 'KES', dial: '+254', timezone: 'Africa/Nairobi', taxLabel: 'VAT' },
  ZA: { currency: 'ZAR', dial: '+27', timezone: 'Africa/Johannesburg', taxLabel: 'VAT' },
  MY: { currency: 'MYR', dial: '+60', timezone: 'Asia/Kuala_Lumpur', taxLabel: 'SST' },
  SG: { currency: 'SGD', dial: '+65', timezone: 'Asia/Singapore', taxLabel: 'GST' },
  ID: { currency: 'IDR', dial: '+62', timezone: 'Asia/Jakarta', taxLabel: 'VAT' },
  PH: { currency: 'PHP', dial: '+63', timezone: 'Asia/Manila', taxLabel: 'VAT' },
  TH: { currency: 'THB', dial: '+66', timezone: 'Asia/Bangkok', taxLabel: 'VAT' },
  JP: { currency: 'JPY', dial: '+81', timezone: 'Asia/Tokyo', taxLabel: 'Consumption Tax' },
  KR: { currency: 'KRW', dial: '+82', timezone: 'Asia/Seoul', taxLabel: 'VAT' },
  CN: { currency: 'CNY', dial: '+86', timezone: 'Asia/Shanghai', taxLabel: 'VAT' },
  BR: { currency: 'BRL', dial: '+55', timezone: 'America/Sao_Paulo', taxLabel: 'Tax' },
  MX: { currency: 'MXN', dial: '+52', timezone: 'America/Mexico_City', taxLabel: 'IVA' },
};

/** Build a market for any ISO country code (preset if one exists). */
function customMarket(countryCode: string): MarketConfig {
  const code = countryCode.toUpperCase();
  if (isMarketCode(code)) return { ...MARKETS[code] };
  const defaults = COUNTRY_DEFAULTS[code];
  const locale = `en-${code}`;
  const currencyCode = defaults?.currency ?? 'USD';
  return {
    code,
    countryName: countryNameFor(code, locale),
    currencyCode,
    currencySymbol: currencySymbolFor(currencyCode, locale),
    locale,
    phoneDialCode: defaults?.dial ?? '',
    defaultCity: 'Your City',
    cities: ['Your City'],
    timezone: defaults?.timezone ?? 'UTC',
    taxRatePercent: 0,
    taxLabel: defaults?.taxLabel ?? 'Tax',
    deliveryFee: 0,
    freeDeliveryThreshold: 0,
    defaultLanguage: 'en',
    paymentMethods: [COD, CARD],
    supportPhone: defaults?.dial ? `${defaults.dial} 000 0000` : '',
    supportEmail: 'help@example.com',
  };
}

/**
 * Apply VITE_* overrides on top of a base market. This is what makes any
 * city/country work without code changes; every field is optional.
 */
function applyEnvOverrides(base: MarketConfig): MarketConfig {
  const market: MarketConfig = { ...base, cities: [...base.cities] };

  const countryCode = envVal('VITE_COUNTRY_CODE').toUpperCase();
  if (countryCode && countryCode !== market.code) {
    // Country changed away from the preset: start from that country's
    // defaults instead of mixing e.g. PK currency into a CA deployment.
    Object.assign(market, customMarket(countryCode));
  }
  if (envVal('VITE_COUNTRY_NAME')) market.countryName = envVal('VITE_COUNTRY_NAME');
  if (envVal('VITE_LOCALE')) market.locale = envVal('VITE_LOCALE');
  if (envVal('VITE_CURRENCY')) {
    market.currencyCode = envVal('VITE_CURRENCY').toUpperCase();
  }
  // Keep a preset's hand-picked symbol (e.g. PK 'Rs.') unless the buyer
  // changed currency/locale/country, then derive it via Intl.
  if (envVal('VITE_CURRENCY_SYMBOL')) {
    market.currencySymbol = envVal('VITE_CURRENCY_SYMBOL');
  } else if (envVal('VITE_CURRENCY') || envVal('VITE_LOCALE') || (countryCode && countryCode !== base.code)) {
    market.currencySymbol = currencySymbolFor(market.currencyCode, market.locale);
  }
  if (envVal('VITE_DIAL_CODE')) market.phoneDialCode = envVal('VITE_DIAL_CODE');
  if (envVal('VITE_TIMEZONE')) market.timezone = envVal('VITE_TIMEZONE');
  if (envVal('VITE_TAX_LABEL')) market.taxLabel = envVal('VITE_TAX_LABEL');
  market.taxRatePercent = envNum('VITE_TAX_RATE', market.taxRatePercent);
  market.deliveryFee = envNum('VITE_DELIVERY_FEE', market.deliveryFee);
  market.freeDeliveryThreshold = envNum('VITE_FREE_DELIVERY_THRESHOLD', market.freeDeliveryThreshold);
  const language = envVal('VITE_LANGUAGE').toLowerCase();
  if (language === 'en' || language === 'ur' || language === 'ar') {
    market.defaultLanguage = language;
  }

  // City is free text: any city name works, no fixed list.
  if (envVal('VITE_CITY')) market.defaultCity = envVal('VITE_CITY');
  const cities = envVal('VITE_CITIES')
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean);
  if (cities.length > 0) market.cities = cities;
  if (!market.cities.includes(market.defaultCity)) {
    market.cities = [market.defaultCity, ...market.cities];
  }
  return market;
}

/**
 * Resolve the active market.
 * Demo switch (?market= / localStorage) returns a pure preset.
 * Otherwise: VITE_COUNTRY_CODE (any country) or VITE_MARKET preset or PK,
 * with all VITE_* overrides applied on top.
 */
export function resolveMarket(): MarketConfig {
  if (typeof window !== 'undefined') {
    const fromQuery = new URLSearchParams(window.location.search).get('market');
    if (isMarketCode(fromQuery)) return MARKETS[fromQuery.toUpperCase() as MarketCode];
    try {
      const stored = window.localStorage.getItem('zaikadrop-market');
      if (isMarketCode(stored)) return MARKETS[stored.toUpperCase() as MarketCode];
    } catch {
      /* storage unavailable */
    }
  }
  const countryCode = envVal('VITE_COUNTRY_CODE').toUpperCase();
  const preset = envVal('VITE_MARKET');
  const base = countryCode
    ? customMarket(countryCode)
    : isMarketCode(preset)
      ? { ...MARKETS[preset.toUpperCase() as MarketCode] }
      : { ...MARKETS.PK };
  return applyEnvOverrides(base);
}

export const ACTIVE_MARKET: MarketConfig = resolveMarket();

/**
 * Format an amount in the active market's currency via Intl.NumberFormat.
 * PKR keeps whole rupees (no paisa), matching the original display.
 * Unknown/invalid currency or locale codes degrade gracefully to
 * "CODE 1,250.00" instead of crashing the app.
 */
export function formatMoney(amount: number, market: MarketConfig = ACTIVE_MARKET): string {
  try {
    return new Intl.NumberFormat(market.locale, {
      style: 'currency',
      currency: market.currencyCode,
      ...(market.currencyCode === 'PKR' ? { maximumFractionDigits: 0 } : {}),
    }).format(amount);
  } catch {
    try {
      return new Intl.NumberFormat('en', {
        style: 'currency',
        currency: market.currencyCode,
      }).format(amount);
    } catch {
      return `${market.currencyCode} ${amount.toLocaleString('en', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    }
  }
}
