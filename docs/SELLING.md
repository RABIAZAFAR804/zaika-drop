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
- Role accounts: customer, admin, **partner** (restaurant owner) and
  **rider**. Public signup is always a customer; admin creates
  partner/rider accounts (Admin → Partners & Riders) or changes roles.
  Partners see/edit only their own restaurants and their orders
  (confirmed → preparing → picked up); riders see only orders admin
  assigned to them and mark picked up / delivered.
- Rider GPS: an assigned rider can share live browser-geolocation
  from the rider panel; the customer tracking screen then shows the
  real coordinates, last-updated time and a map link. Until then it
  clearly labels tracking as simulated. Location is visible only to
  that order's customer, admin, assigned rider and owning partner.
- Stripe Checkout skeleton (buyer's own keys): card checkout session,
  success/cancel return, signature-verified webhook marking orders
  paid/failed. Without keys, Card is disabled in checkout and
  COD/Raast/wallets work as before.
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
- i18n: English / Urdu / Arabic for navbar, home headings,
  cart/checkout, tracking, login, footer main labels and the rider
  panel; language switcher in the navbar, RTL for Urdu/Arabic.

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
6. **Deploy** on the client's hosting and point their domain at it.
   Easiest is **Vercel**: the repo ships `vercel.json` + `api/index.ts`,
   so importing the repo serves the frontend statically and runs the
   Express API as a serverless function. Set the env vars from step 3/5
   in Vercel → Settings → Environment Variables (use Neon's **pooled**
   `-pooler` connection string for `NEON_DATABASE_URL`, plus
   `SESSION_SECRET` and `APP_URL=https://<their-domain>`), then
   redeploy. A plain Node host also works (`bun run build` +
   `NODE_ENV=production bun run start`). Either way verify
   `GET /api/health` returns `databaseReady: true`. Full steps are in
   the README "Deploy on Vercel" section.
7. **Payments (Stripe, optional)**: the client creates their own
   Stripe account, then in `.env` set `STRIPE_SECRET_KEY` (Dashboard →
   Developers → API keys) and optionally `STRIPE_CURRENCY`. In the
   Stripe Dashboard add a webhook endpoint
   `<APP_URL>/api/payments/stripe/webhook` listening to
   `checkout.session.completed`, `checkout.session.expired` and
   `payment_intent.payment_failed`; copy its signing secret into
   `STRIPE_WEBHOOK_SECRET`. Restart the server — the Card option in
   checkout enables itself, customers are redirected to Stripe
   Checkout, and the webhook marks the order `paid`/`failed`
   (visible in Admin → Orders). Test with Stripe test-mode keys and
   test cards first; never share live keys in chat or commit them.
   Note Stripe availability varies by country; where Stripe is not
   available the client keeps COD/manual methods or commissions a
   local gateway integration.
8. **Partner/rider accounts**: sign in as admin → Partners & Riders
   tab → create accounts with temporary passwords, assign each
   restaurant its owner (partner-created restaurants are owned
   automatically), and assign riders to active orders from the same
   tab.

Quick demo trick: open the app with `?market=AE` (or `GB`, `SA`, `US`)
to preview another market's currency, city and payment methods without
rebuilding. Language can be switched from the navbar.

## Honest limitations (tell the buyer before taking money)

- **Stripe is a skeleton, not a full payments product.** Checkout +
  webhook paid/failed tracking are wired, but refunds, payouts/
  split payments to partners, Apple Pay/mada wallets and local
  gateways (Telr, Moyasar, JazzCash/EasyPaisa APIs) are not. The
  buyer supplies their own Stripe account/keys and carries Stripe
  fees and compliance.
- **Rider GPS is browser-based.** It works while the rider keeps the
  rider panel open with location permission; there is no native
  rider app or background tracking. Rider chat is still simulated.
- **One market per deployment.** Multi-country from a single instance
  (per-user country switching with separate catalogs) is not built;
  run one deployment per country/client.
- **i18n covers main screens, not everything.** Home, cart/checkout,
  tracking, login, footer and rider labels are translated (en/ur/ar,
  RTL included); deep admin/partner dashboard copy and catalog
  content (dish/store names) stay in the buyer's catalog language.
- **Tax is configuration, not accounting.** Tax rate/label exist per
  market, but tax-inclusive pricing, invoices and filing are the
  client's responsibility.
- Auth rate limiting is in-memory (per server instance; on Vercel,
  per warm serverless instance); scale-out needs a shared store.
  Likewise the no-database in-memory fallback is preview-only —
  production must set `NEON_DATABASE_URL` (pooled string on Vercel)
  and a fixed `SESSION_SECRET`. Firebase/Gemini dependencies are present but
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
