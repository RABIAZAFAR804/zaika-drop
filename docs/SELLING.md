# Selling ZaikaDrop as a white-label product

ZaikaDrop is a multi-vendor food, grocery and medicine delivery platform
that can be rebranded and launched in a new country by configuration.
This document is the honest sales/setup guide: what a buyer gets, what
setup involves, and what is **not** included yet.

## What the buyer gets

- Customer web app: browse restaurants/stores by category, search,
  cart with promos, checkout, live order tracking screen, order history.
- Admin dashboard: manage stores/menus, order statuses, commissions,
  payouts and sales reports (CSV export).
- Partner dashboard screens for store owners (see limitations).
- Auth: email/password (scrypt-hashed, rate-limited) + optional
  Google OAuth. Order creation requires sign-in; duplicate order IDs
  are rejected; order status is admin-controlled.
- Backend: Express API + Neon PostgreSQL (`users`, `restaurants`,
  `orders`), schema + seed script (`db/schema.sql`, `bun run db:seed`).
- White-label configuration: brand name, tagline, logo, colors,
  support contact and admin email via `.env` (`VITE_BRAND_*`).
- Any-city / any-country configuration (`src/config/markets.ts`):
  PK, AE, SA, GB, US are built-in presets, and **any other country**
  works by `.env` alone (`VITE_COUNTRY_CODE` + `VITE_CITY`, free text)
  — currency/locale formatting via `Intl`, timezone, tax label/rate,
  delivery fee + free-delivery threshold, phone dial code and
  payment-method list. No code change per city or country.
- i18n foundation: English / Urdu / Arabic strings for key labels,
  language switcher in the navbar, RTL document direction for Urdu/Arabic.

## Setup checklist for a new country / client

1. **Pick the city/country** in `.env` — any city in any country, no
   code changes. Preset shortcut: `VITE_MARKET=PK|AE|SA|GB|US`.
   Anywhere else: `VITE_COUNTRY_CODE` (ISO code) + `VITE_CITY`
   (free text), plus optional overrides (`VITE_CITIES`,
   `VITE_CURRENCY`, `VITE_LOCALE`, `VITE_DIAL_CODE`, `VITE_TIMEZONE`,
   `VITE_TAX_LABEL`, `VITE_TAX_RATE`, `VITE_DELIVERY_FEE`,
   `VITE_FREE_DELIVERY_THRESHOLD`). Overrides also apply on presets,
   e.g. `VITE_MARKET=PK` + `VITE_CITY=Multan`. Worked examples:

   ```bash
   # Toronto, Canada (CAD)
   VITE_COUNTRY_CODE=CA
   VITE_CITY=Toronto
   VITE_CITIES=Toronto,Mississauga,Scarborough
   VITE_CURRENCY=CAD
   VITE_LOCALE=en-CA
   VITE_DIAL_CODE=+1
   VITE_TIMEZONE=America/Toronto
   VITE_TAX_LABEL=HST
   VITE_TAX_RATE=13
   VITE_DELIVERY_FEE=4.99
   VITE_FREE_DELIVERY_THRESHOLD=40
   ```

   ```bash
   # Sydney, Australia (AUD)
   VITE_COUNTRY_CODE=AU
   VITE_CITY=Sydney
   VITE_CURRENCY=AUD
   VITE_LOCALE=en-AU
   VITE_DIAL_CODE=+61
   VITE_TIMEZONE=Australia/Sydney
   VITE_TAX_LABEL=GST
   VITE_TAX_RATE=10
   VITE_DELIVERY_FEE=5.99
   VITE_FREE_DELIVERY_THRESHOLD=45
   ```

   ```bash
   # Doha, Qatar (QAR)
   VITE_COUNTRY_CODE=QA
   VITE_CITY=Doha
   VITE_CITIES=Doha,Al Rayyan,Lusail
   VITE_CURRENCY=QAR
   VITE_LOCALE=en-QA
   VITE_DIAL_CODE=+974
   VITE_TIMEZONE=Asia/Qatar
   VITE_TAX_LABEL=VAT
   VITE_TAX_RATE=0
   VITE_DELIVERY_FEE=10
   VITE_FREE_DELIVERY_THRESHOLD=100
   ```
2. **Rebrand**: `VITE_BRAND_NAME`, `VITE_BRAND_TAGLINE`,
   `VITE_BRAND_LOGO_URL` (or replace `public/logo.svg`),
   `VITE_BRAND_COLOR_PRIMARY/STRONG/DEEP`, `VITE_SUPPORT_PHONE`,
   `VITE_SUPPORT_EMAIL`, `VITE_ADMIN_EMAIL`. Rebuild after changes
   (`bun run build`) — `VITE_*` values are baked in at build time.
3. **Database**: create the client's own Neon project, set
   `NEON_DATABASE_URL`, run `bun run db:seed` (creates tables and
   loads the starter catalog; safe to re-run).
4. **Replace demo data**: the starter catalog in `src/data/seed.ts`
   is Vehari demo stores with PKR-scale prices. Replace it with the
   client's real stores, menus, images and **local-currency prices**
   before launch. Demo orders/addresses/riders in the seed are also
   sample data.
5. **Server env**: `SESSION_SECRET` (long random string), `APP_URL`,
   optional `ADMIN_EMAIL`/`ADMIN_PASSWORD`, optional Google OAuth
   (`GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`, redirect
   `<APP_URL>/auth/callback`).
6. **Deploy** the Express server + built frontend on the client's
   hosting, point their domain at it, verify `GET /api/health`.
7. **Payments**: connect the client's payment gateway (see below).

Quick demo trick: open the app with `?market=AE` (or `GB`, `SA`, `US`)
to preview another market's currency, city and payment methods without
rebuilding. Language can be switched from the navbar.

## Honest limitations (tell the buyer before taking money)

- **No payment gateway is integrated.** Cash on delivery and manual
  methods (Raast/JazzCash/EasyPaisa in PK) work as order options;
  card/Apple Pay/mada entries in other markets are placeholders.
  The buyer (or you, as paid setup work) must integrate a gateway
  such as Stripe, Telr, Moyasar or a local provider, including
  webhooks and refunds.
- **Partner/rider accounts are partial.** Listings and order statuses
  are managed by the admin; separate restaurant-owner logins with
  scoped permissions are not finished.
- **Rider tracking is simulated.** The tracking screen shows progress
  and chat UI, but there is no real rider assignment or GPS feed.
- **One market per deployment.** Multi-country from a single instance
  (per-user country switching with separate catalogs) is not built;
  run one deployment per country/client.
- **i18n is a foundation.** Key labels are translated (en/ur/ar) with
  RTL support; the full app text is not translated yet.
- **Tax is configuration, not accounting.** Tax rate/label exist per
  market, but tax-inclusive pricing, invoices and filing are the
  client's responsibility.
- Auth rate limiting is in-memory (per server instance); scale-out
  needs a shared store. Firebase/Gemini dependencies are present but
  largely unused and can be removed for a leaner handover.

## Pricing / licensing advice (no guarantees)

Two common models for selling this kind of software:

1. **Per-client setup + license (recommended to start):** charge a
   one-time setup fee per client (rebrand, market config, database,
   seed their catalog, deploy) plus an optional monthly maintenance
   fee. You keep the codebase; the client gets a running instance.
   This matches how local businesses actually buy.
2. **One-time source sale:** sell the code once (e.g. on a marketplace)
   at a higher price, with a clear license (single end product vs
   extended/multi-client) and no support obligation beyond what's
   written. Expect buyers to ask for gateway integration and support —
   price that separately.

Whichever model: put in writing what is included (setup, training,
support period), what is not (payment gateway fees, hosting, Neon/
domain costs, app-store apps), and who owns the data and brand assets.
Do not promise revenue, orders or app-store approval — sell the
software and setup, not business results.
