# ZaikaDrop

Food, fresh groceries and medicines delivered in Vehari, Pakistan.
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
