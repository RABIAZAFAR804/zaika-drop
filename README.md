# ZaikaDrop

Food, fresh groceries and medicines delivered locally — a white-label,
multi-market delivery platform. The default deployment is ZaikaDrop in
Vehari, Pakistan; the same codebase can be rebranded and launched in
another country by configuration (see "White-label / multinational").
Customers can browse restaurants and stores, place orders and track them;
the admin can manage listings and move orders through
`confirmed → preparing → picked_up → delivered`.

## Tech stack

- React 19 + TypeScript + Vite + Tailwind CSS (frontend, `src/`)
- Express (`server.ts`) — auth, restaurants and orders API
- Neon PostgreSQL — persistent users, restaurants and orders
- Email/password auth (scrypt-hashed) and optional Google OAuth

Without a database URL the server falls back to in-memory storage, which is
only for previewing the UI: all data is lost on restart.

## Setup

```bash
bun install
cp .env.example .env   # fill in the values below
```

### 1. Create the Neon database

1. Sign in at <https://console.neon.tech> and create a project
   (for example `zaika-drop`).
2. Open **Connect** and copy the connection string.
3. Put it in `.env` as `NEON_DATABASE_URL=postgresql://...`
4. Create the tables and load the starter catalog:

```bash
bun run db:seed
```

This runs `db/schema.sql` (users, restaurants, orders + indexes) and seeds
the starter restaurants/stores. It is safe to re-run. You can also paste
`db/schema.sql` into the Neon SQL Editor instead.

### 2. Environment variables

See `.env.example`. The important ones:

| Variable | Purpose |
| --- | --- |
| `NEON_DATABASE_URL` | Neon PostgreSQL connection string |
| `SESSION_SECRET` | Signs session tokens (`openssl rand -hex 32`) |
| `APP_URL` | Public URL of the app, no trailing slash |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Optional admin account settings |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google sign-in; redirect URI is `<APP_URL>/auth/callback` |

### 3. Run

```bash
bun run dev      # development (Vite middleware + API on one port)
bun run build    # production frontend build into dist/
NODE_ENV=production bun run start
```

Check the server and database connection at `GET /api/health`.

### Deploy on Vercel

The repo is Vercel-ready: `vercel.json` builds the frontend into `dist/`
(served statically by Vercel) and rewrites `/api/*` and `/auth/*` to the
Express app running as a serverless function (`api/index.ts` →
`server.ts`). SPA routes fall back to `index.html`.

1. Import the GitHub repo in Vercel (framework preset: Vite; the build
   command and output directory come from `vercel.json`).
2. In the Vercel project, go to **Settings → Environment Variables** and
   add (Production, and Preview if you use it):

   | Variable | Value |
   | --- | --- |
   | `NEON_DATABASE_URL` | Neon **pooled** connection string: Neon Console → your project → **Connect** → copy the connection string whose host contains `-pooler`. Pooled is important on serverless, where many short-lived instances connect at once. |
   | `SESSION_SECRET` | A long random value, e.g. output of `openssl rand -hex 32`. Required in production; without it every instance signs sessions with a different secret and logins break. |
   | `APP_URL` | Your public URL, no trailing slash, e.g. `https://your-app.vercel.app` (or your custom domain). Used for Google OAuth redirect and Stripe return URLs. |
   | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Optional admin account settings. |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Optional Google sign-in. Register `<APP_URL>/auth/callback` as the redirect URI in Google Cloud Console. |
   | `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `STRIPE_CURRENCY` | Optional card payments (buyer's own Stripe keys). Webhook endpoint: `<APP_URL>/api/payments/stripe/webhook`. |
   | `VITE_*` | Optional white-label/market settings (see below). These are baked in at build time, so changing them needs a redeploy. |

3. **Redeploy** (Deployments → ⋯ → Redeploy, or push a commit). Env var
   changes only apply to new deployments.
4. Verify: open `https://your-app.vercel.app/api/health` — it should
   return `{"ok":true,"databaseConfigured":true,"databaseReady":true}`.

Never put the connection string, `SESSION_SECRET` or any key in code,
in Git, or in chat — only in Vercel's Environment Variables (and your
local `.env`, which is git-ignored).

Serverless notes: the schema is created/migrated lazily and idempotently
on the first database query of each cold start, so no manual migration
step is needed after the first deploy (running `db/schema.sql` in the
Neon SQL Editor also works). The in-memory fallback (no
`NEON_DATABASE_URL`) and the in-memory auth rate limit are per-instance
on Vercel: fine for preview, not for production — always set
`NEON_DATABASE_URL` + `SESSION_SECRET` there.

## API overview

| Route | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | — | Server + database status |
| `POST /api/auth/signup` / `login` / `setup-admin` | — | Email/password auth (rate-limited) |
| `GET /api/auth/google/url`, `GET /auth/callback` | — | Google OAuth popup flow |
| `GET /api/auth/session`, `GET /api/auth/me` | session | Current user |
| `GET /api/restaurants` | — | Published restaurants/stores |
| `POST /api/restaurants` | admin/partner | Manage listings (partner: own only) |
| `DELETE /api/restaurants/:id` | admin | Delete a listing |
| `GET /api/partner/restaurants` | partner/admin | Own restaurants |
| `GET /api/admin/users`, `POST /api/admin/users`, `PATCH /api/admin/users/:id/role` | admin | Partner/rider accounts |
| `GET /api/orders` | signed in | Role-scoped orders (customer/partner/rider/admin) |
| `POST /api/orders` | signed in | Place an order (starts `confirmed`, `unpaid`) |
| `PATCH /api/orders/:id/status` | admin/partner/rider | Scoped status transitions |
| `PATCH /api/orders/:id/assign-rider` | admin | Assign a rider |
| `POST/GET /api/orders/:id/location` | assigned rider / order parties | Live rider GPS |
| `GET /api/payments/stripe/status`, `POST /api/orders/:id/stripe-checkout` | — / signed in | Stripe Checkout (buyer keys) |
| `POST /api/payments/stripe/webhook` | Stripe signature | Marks orders paid/failed |

## Known limitations

- Stripe Checkout is a skeleton (buyer supplies `STRIPE_SECRET_KEY` +
  `STRIPE_WEBHOOK_SECRET`; see docs/SELLING.md). Without keys, Card is
  disabled and COD/manual Raast keep working. No refunds/payouts yet.
- Rider GPS is browser geolocation from the rider panel (no native
  rider app/background tracking); rider chat is still simulated.
- Auth rate limiting is in-memory, so it is per server instance
  (on Vercel: per warm serverless instance).

## White-label / multinational — any city, any country

One deployment serves one city/market, but that city can be **anywhere
in the world** and is set purely by `.env` — no code changes. Branding
lives in `src/config/brand.ts`, market logic in `src/config/markets.ts`.

Preset shortcuts: **PK** (Pakistan, PKR, Raast/JazzCash/EasyPaisa),
**AE** (UAE, AED, VAT 5%), **SA** (Saudi Arabia, SAR, VAT 15%, Arabic
default), **GB** (UK, GBP, VAT 20%) and **US** (USD). For any other
country, set `VITE_COUNTRY_CODE` + `VITE_CITY`; currency symbol, country
name and formatting come from the browser's `Intl` APIs, with sensible
defaults (currency/dial code/timezone) for common buyer countries.
Every value can be overridden: `VITE_CITIES`, `VITE_CURRENCY`,
`VITE_LOCALE`, `VITE_DIAL_CODE`, `VITE_TIMEZONE`, `VITE_TAX_LABEL`,
`VITE_TAX_RATE`, `VITE_DELIVERY_FEE`, `VITE_FREE_DELIVERY_THRESHOLD`.
Overrides also apply on top of a preset (e.g. `VITE_MARKET=PK` +
`VITE_CITY=Multan` sells in Multan with PKR/Raast).

Examples (`.env`, then rebuild with `bun run build`):

```bash
# Toronto, Canada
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
VITE_BRAND_NAME=BuyerBrand
VITE_SUPPORT_PHONE=+1 ...
VITE_SUPPORT_EMAIL=help@buyerbrand.ca
VITE_ADMIN_EMAIL=admin@buyerbrand.ca
```

```bash
# Sydney, Australia:  VITE_COUNTRY_CODE=AU  VITE_CITY=Sydney
#   VITE_CURRENCY=AUD VITE_LOCALE=en-AU VITE_DIAL_CODE=+61
#   VITE_TIMEZONE=Australia/Sydney VITE_TAX_LABEL=GST VITE_TAX_RATE=10
# Doha, Qatar:        VITE_COUNTRY_CODE=QA  VITE_CITY=Doha
#   VITE_CURRENCY=QAR VITE_LOCALE=en-QA VITE_DIAL_CODE=+974
#   VITE_TIMEZONE=Asia/Qatar VITE_TAX_LABEL=VAT
```

Then create the buyer's own Neon database, run `bun run db:seed`, and
replace the demo catalog in `src/data/seed.ts` (the Vehari starter
stores, PKR-scale prices) with the buyer's real stores, menus and
local-currency prices. For a quick demo, open the app with `?market=GB`
to preview a preset market's currency/city/payments.

UI strings: `src/i18n/strings.ts` (English, Urdu, Arabic; Urdu/Arabic
switch the document to RTL). Navbar, home headings, cart/checkout,
tracking, login, footer and rider labels are translated; deep
admin/partner copy and catalog content are not.

Selling this as a product (what the buyer gets, setup checklist, honest
limitations, pricing models) is documented in
[docs/SELLING.md](docs/SELLING.md).
