/**
 * Create the ZaikaDrop tables in Neon and load the starter catalog.
 *
 * Usage:
 *   NEON_DATABASE_URL="postgresql://..." bun run db:seed
 * or put NEON_DATABASE_URL in a local .env file (never commit it).
 *
 * Safe to re-run: tables use IF NOT EXISTS and restaurants are upserted.
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { INITIAL_RESTAURANTS } from '../src/data/seed';

const { Pool } = pg;

async function main() {
  const connectionString = (process.env.NEON_DATABASE_URL || '').trim();
  if (!/^postgres(ql)?:\/\//i.test(connectionString)) {
    console.error(
      'NEON_DATABASE_URL is missing or invalid.\n' +
        'Create a project at https://console.neon.tech, copy its connection ' +
        'string, and put it in .env (see .env.example).'
    );
    process.exit(1);
  }

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: true },
    max: 5,
  });

  try {
    const schemaPath = path.resolve(process.cwd(), 'db/schema.sql');
    await pool.query(fs.readFileSync(schemaPath, 'utf8'));
    console.log('Tables ready: users, restaurants, orders');

    for (const restaurant of INITIAL_RESTAURANTS) {
      await pool.query(
        `INSERT INTO restaurants (id, owner_id, payload, updated_at)
         VALUES ($1, NULL, $2::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE
           SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [restaurant.id, JSON.stringify(restaurant)]
      );
    }
    console.log(`Seeded ${INITIAL_RESTAURANTS.length} restaurants/stores.`);

    const counts = await pool.query(
      `SELECT
         (SELECT COUNT(*)::int FROM users) AS users,
         (SELECT COUNT(*)::int FROM restaurants) AS restaurants,
         (SELECT COUNT(*)::int FROM orders) AS orders`
    );
    console.log('Row counts:', counts.rows[0]);
    console.log('Neon database is ready.');
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Seed failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
