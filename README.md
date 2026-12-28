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

## API overview

| Route | Auth | Purpose |
| --- | --- | --- |
| `GET /api/health` | — | Server + database status |
| `POST /api/auth/signup` / `login` / `setup-admin` | — | Email/password auth (rate-limited) |
| `GET /api/auth/google/url`, `GET /auth/callback` | — | Google OAuth popup flow |
| `GET /api/auth/session`, `GET /api/auth/me` | session | Current user |
| `GET /api/restaurants` | — | Published restaurants/stores |
| `POST /api/restaurants`, `DELETE /api/restaurants/:id` | admin | Manage listings |
| `GET /api/orders` | signed in | Own orders (admin sees all) |
| `POST /api/orders` | signed in | Place an order (starts as `confirmed`) |
| `PATCH /api/orders/:id/status` | admin | Update order status |

## Known limitations

- Payments are cash on delivery / manual Raast; there is no payment gateway.
- Partner (restaurant owner) accounts are not separate yet — listings and
  order statuses are managed by the admin.
- Rider chat and live map movement in the tracking screen are simulated;
  real rider assignment/GPS is not wired up.
- Auth rate limiting is in-memory, so it is per server instance.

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

UI strings foundation: `src/i18n/strings.ts` (English, Urdu, Arabic;
Urdu/Arabic switch the document to RTL). Key labels are translated;
full-app translation is a Phase 2 item.

Selling this as a product (what the buyer gets, setup checklist, honest
limitations, pricing models) is documented in
[docs/SELLING.md](docs/SELLING.md).
