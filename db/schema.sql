-- ZaikaDrop — Neon PostgreSQL schema
-- Run this in the Neon SQL Editor, or use `bun run db:seed` which creates
-- the same tables and also loads the starter restaurants/stores.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('admin', 'customer', 'partner', 'rider')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS restaurants (
  id TEXT PRIMARY KEY,
  owner_id TEXT,
  payload JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_email TEXT,
  rider_id TEXT,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  status TEXT NOT NULL CHECK (
    status IN ('confirmed', 'preparing', 'picked_up', 'delivered', 'declined')
  ),
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_restaurants_updated_at
  ON restaurants (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id);
CREATE INDEX IF NOT EXISTS idx_orders_user_email ON orders (user_email);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);

-- Phase 2 migration for databases created before partner/rider roles,
-- rider assignment and payment tracking. Safe to re-run.
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('admin', 'customer', 'partner', 'rider'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS rider_id TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid';
CREATE INDEX IF NOT EXISTS idx_orders_rider_id ON orders (rider_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_owner_id ON restaurants (owner_id);
