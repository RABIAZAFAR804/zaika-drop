import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import pg from 'pg';

const { Pool } = pg;

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = 'rabiazafar.web@gmail.com';
const NEON_DATABASE_URL = (process.env.NEON_DATABASE_URL || '').trim();
const ENV_ADMIN_PASSWORD = (process.env.ADMIN_PASSWORD || '').trim();
const SESSION_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'customer';
}

interface StoredUser extends AuthUser {
  passwordHash: string;
  createdAt: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
}

// ---------------------------------------------------------------------------
// Neon PostgreSQL Pool (lazy initialization — no startup probes)
// ---------------------------------------------------------------------------
const hasNeon = NEON_DATABASE_URL.length > 0 && /^postgres(ql)?:\/\//i.test(NEON_DATABASE_URL);
const pool = hasNeon
  ? new Pool({
      connectionString: NEON_DATABASE_URL,
      ssl: { rejectUnauthorized: true },
      max: 10,
      idleTimeoutMillis: 30_000,
    })
  : null;

let schemaReadyPromise: Promise<void> | null = null;

async function ensureSchema(): Promise<void> {
  if (!pool) return;
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          display_name TEXT NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'customer',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS restaurants (
          id TEXT PRIMARY KEY,
          owner_id TEXT,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          user_email TEXT,
          status TEXT NOT NULL,
          payload JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

// In-memory fallback store used seamlessly when NEON_DATABASE_URL is not yet configured
const memUsers = new Map<string, StoredUser>();
const memRestaurants = new Map<string, Record<string, unknown>>();
const memOrders = new Map<string, { userId: string | null; userEmail: string | null; payload: Record<string, unknown> }>();

// ---------------------------------------------------------------------------
// Password Hashing & HMAC Session Tokens
// ---------------------------------------------------------------------------
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexKey] = parts;
  if (!salt || !hexKey) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(hexKey, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

function verifyPlainSecret(input: string, secret: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(secret).digest();
  return crypto.timingSafeEqual(a, b);
}

function signToken(user: AuthUser): string {
  const payloadObj = {
    sub: user.id,
    email: user.email,
    name: user.displayName,
    role: user.role,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  try {
    const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      sub?: string;
      email?: string;
      name?: string;
      role?: string;
      exp?: number;
    };
    if (!parsed.sub || !parsed.email || !parsed.exp || Date.now() > parsed.exp) return null;
    return {
      id: parsed.sub,
      email: parsed.email,
      displayName: parsed.name || parsed.email.split('@')[0],
      role: parsed.role === 'admin' ? 'admin' : 'customer',
    };
  } catch {
    return null;
  }
}

function normalizeEmail(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 200;
}

// ---------------------------------------------------------------------------
// Data Access Helpers (Parameterized SQL on Neon, clean fallback otherwise)
// ---------------------------------------------------------------------------
async function findUserByEmail(email: string): Promise<StoredUser | null> {
  if (pool) {
    await ensureSchema();
    const res = await pool.query(
      'SELECT id, email, display_name, password_hash, role, created_at FROM users WHERE email = $1 LIMIT 1',
      [email]
    );
    const row = res.rows[0];
    if (!row) return null;
    return {
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      passwordHash: String(row.password_hash),
      role: row.role === 'admin' ? 'admin' : 'customer',
      createdAt: String(row.created_at),
    };
  }
  return memUsers.get(email) ?? null;
}

async function createUser(user: StoredUser): Promise<void> {
  if (pool) {
    await ensureSchema();
    await pool.query(
      `INSERT INTO users (id, email, display_name, password_hash, role)
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, user.email, user.displayName, user.passwordHash, user.role]
    );
    return;
  }
  memUsers.set(user.email, user);
}

async function isAdminConfigured(): Promise<boolean> {
  if (ENV_ADMIN_PASSWORD.length > 0) return true;
  const existingAdmin = await findUserByEmail(ADMIN_EMAIL);
  return Boolean(existingAdmin);
}

// ---------------------------------------------------------------------------
// Auth Middleware
// ---------------------------------------------------------------------------
function extractBearer(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function attachUser(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const token = extractBearer(req);
  if (token) {
    req.authUser = verifyToken(token) ?? undefined;
  }
  next();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearer(req);
  const user = token ? verifyToken(token) : null;
  if (!user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  req.authUser = user;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearer(req);
  const user = token ? verifyToken(token) : null;
  if (!user || user.role !== 'admin' || user.email.toLowerCase() !== ADMIN_EMAIL) {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  req.authUser = user;
  next();
}

// ---------------------------------------------------------------------------
// Express App
// ---------------------------------------------------------------------------
const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Public bootstrap check — reveals only whether admin account is claimed yet
app.get('/api/auth/bootstrap-status', async (_req: Request, res: Response) => {
  try {
    const adminConfigured = await isAdminConfigured();
    res.json({ adminConfigured, databaseReady: hasNeon });
  } catch (err) {
    console.error('Bootstrap status error:', err);
    res.status(500).json({ error: 'Could not check authentication status.' });
  }
});

// Customer Sign Up
app.post('/api/auth/signup', async (req: Request, res: Response) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 80)
        : email.split('@')[0];

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (email === ADMIN_EMAIL) {
      res.status(409).json({
        error: 'This email is reserved for the admin account. Please use Admin Sign In or Setup.',
      });
      return;
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      email,
      displayName,
      passwordHash: hashPassword(password),
      role: 'customer',
      createdAt: new Date().toISOString(),
    };
    await createUser(newUser);

    const authUser: AuthUser = {
      id: newUser.id,
      email: newUser.email,
      displayName: newUser.displayName,
      role: newUser.role,
    };
    res.status(201).json({ token: signToken(authUser), user: authUser });
  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Unable to create account right now. Please try again.' });
  }
});

// One-time Admin First-Run Claim (only allowed when ENV_ADMIN_PASSWORD is empty & no admin exists yet)
app.post('/api/auth/setup-admin', async (req: Request, res: Response) => {
  try {
    const email = normalizeEmail(req.body?.email || ADMIN_EMAIL);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 80)
        : 'ZaikaDrop Admin';

    if (email !== ADMIN_EMAIL) {
      res.status(403).json({ error: 'Only the configured admin email can complete initial setup.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters.' });
      return;
    }

    if (await isAdminConfigured()) {
      res.status(409).json({ error: 'Admin password is already set. Please sign in.' });
      return;
    }

    const adminUser: StoredUser = {
      id: 'usr_admin_primary',
      email: ADMIN_EMAIL,
      displayName,
      passwordHash: hashPassword(password),
      role: 'admin',
      createdAt: new Date().toISOString(),
    };
    await createUser(adminUser);

    const authUser: AuthUser = {
      id: adminUser.id,
      email: adminUser.email,
      displayName: adminUser.displayName,
      role: 'admin',
    };
    res.status(201).json({ token: signToken(authUser), user: authUser });
  } catch (err) {
    console.error('Setup admin error:', err);
    res.status(500).json({ error: 'Unable to complete admin setup. Please try again.' });
  }
});

// Email & Password Login (Customer or Admin)
app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter both email and password.' });
      return;
    }

    // ADMIN_PASSWORD env override takes precedence for admin account
    if (email === ADMIN_EMAIL && ENV_ADMIN_PASSWORD.length > 0) {
      if (!verifyPlainSecret(password, ENV_ADMIN_PASSWORD)) {
        res.status(401).json({ error: 'Incorrect email or password.' });
        return;
      }
      const adminUser: AuthUser = {
        id: 'usr_admin_primary',
        email: ADMIN_EMAIL,
        displayName: 'ZaikaDrop Admin',
        role: 'admin',
      };
      res.json({ token: signToken(adminUser), user: adminUser });
      return;
    }

    const stored = await findUserByEmail(email);
    if (!stored || !verifyPassword(password, stored.passwordHash)) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }

    const authUser: AuthUser = {
      id: stored.id,
      email: stored.email,
      displayName: stored.displayName,
      role: stored.email === ADMIN_EMAIL ? 'admin' : 'customer',
    };
    res.json({ token: signToken(authUser), user: authUser });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now. Please try again.' });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

// ---------------------------------------------------------------------------
// Restaurants API
// ---------------------------------------------------------------------------
app.get('/api/restaurants', async (_req: Request, res: Response) => {
  try {
    if (pool) {
      await ensureSchema();
      const result = await pool.query('SELECT payload FROM restaurants ORDER BY updated_at DESC');
      res.json({ restaurants: result.rows.map((r) => r.payload) });
      return;
    }
    res.json({ restaurants: Array.from(memRestaurants.values()) });
  } catch (err) {
    console.error('Fetch restaurants error:', err);
    res.status(500).json({ error: 'Unable to load restaurants.' });
  }
});

app.post('/api/restaurants', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const rest = req.body as Record<string, unknown> | undefined;
    const id = typeof rest?.id === 'string' ? rest.id.trim() : '';
    const name = typeof rest?.name === 'string' ? rest.name.trim() : '';
    if (!id || !name) {
      res.status(400).json({ error: 'Valid restaurant id and name are required.' });
      return;
    }
    if (pool) {
      await ensureSchema();
      await pool.query(
        `INSERT INTO restaurants (id, owner_id, payload, updated_at)
         VALUES ($1, $2, $3::jsonb, NOW())
         ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
        [id, req.authUser?.id ?? null, JSON.stringify(rest)]
      );
    } else {
      memRestaurants.set(id, rest as Record<string, unknown>);
    }
    res.status(201).json({ restaurant: rest });
  } catch (err) {
    console.error('Save restaurant error:', err);
    res.status(500).json({ error: 'Unable to save restaurant.' });
  }
});

app.delete('/api/restaurants/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'Restaurant id is required.' });
      return;
    }
    if (pool) {
      await ensureSchema();
      await pool.query('DELETE FROM restaurants WHERE id = $1', [id]);
    } else {
      memRestaurants.delete(id);
    }
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete restaurant error:', err);
    res.status(500).json({ error: 'Unable to delete restaurant.' });
  }
});

// ---------------------------------------------------------------------------
// Orders API
// ---------------------------------------------------------------------------
app.get('/api/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    if (pool) {
      await ensureSchema();
      const result =
        user.role === 'admin'
          ? await pool.query('SELECT payload FROM orders ORDER BY created_at DESC')
          : await pool.query(
              'SELECT payload FROM orders WHERE user_id = $1 OR user_email = $2 ORDER BY created_at DESC',
              [user.id, user.email]
            );
      res.json({ orders: result.rows.map((r) => r.payload) });
      return;
    }

    const list = Array.from(memOrders.values())
      .filter((o) => user.role === 'admin' || o.userId === user.id || o.userEmail === user.email)
      .map((o) => o.payload);
    res.json({ orders: list });
  } catch (err) {
    console.error('Fetch orders error:', err);
    res.status(500).json({ error: 'Unable to load orders.' });
  }
});

app.post('/api/orders', attachUser, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const order = req.body as Record<string, unknown> | undefined;
    const id = typeof order?.id === 'string' ? order.id.trim() : '';
    const status = typeof order?.status === 'string' ? order.status : 'confirmed';
    if (!id || !Array.isArray(order?.items)) {
      res.status(400).json({ error: 'Valid order data is required.' });
      return;
    }
    const userId = req.authUser?.id ?? null;
    const userEmail = req.authUser?.email ?? null;
    if (pool) {
      await ensureSchema();
      await pool.query(
        `INSERT INTO orders (id, user_id, user_email, status, payload, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, NOW(), NOW())
         ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, payload = EXCLUDED.payload, updated_at = NOW()`,
        [id, userId, userEmail, status, JSON.stringify(order)]
      );
    } else {
      memOrders.set(id, { userId, userEmail, payload: order as Record<string, unknown> });
    }
    res.status(201).json({ order });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Unable to save order.' });
  }
});

app.patch('/api/orders/:id/status', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    const status = typeof req.body?.status === 'string' ? req.body.status : '';
    const allowed = new Set(['confirmed', 'preparing', 'picked_up', 'delivered', 'declined']);
    if (!id || !allowed.has(status)) {
      res.status(400).json({ error: 'Valid order id and status are required.' });
      return;
    }
    if (pool) {
      await ensureSchema();
      await pool.query(
        `UPDATE orders
         SET status = $1,
             payload = jsonb_set(payload, '{status}', to_jsonb($1::text), true),
             updated_at = NOW()
         WHERE id = $2`,
        [status, id]
      );
    } else {
      const entry = memOrders.get(id);
      if (entry) {
        entry.payload = { ...entry.payload, status };
      }
    }
    res.json({ updated: true, id, status });
  } catch (err) {
    console.error('Update order status error:', err);
    res.status(500).json({ error: 'Unable to update order status.' });
  }
});

// ---------------------------------------------------------------------------
// Vite Dev Middleware or Static Production Build
// ---------------------------------------------------------------------------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `ZaikaDrop server running on http://0.0.0.0:${PORT} (${hasNeon ? 'Neon PostgreSQL' : 'In-memory preview fallback'})`
    );
  });
}

void startServer();
