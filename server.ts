import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import pg from 'pg';

const { Pool } = pg;

const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'rabiazafar.web@gmail.com').trim().toLowerCase();
const NEON_DATABASE_URL = (process.env.NEON_DATABASE_URL || '').trim();
const SESSION_SECRET =
  (process.env.SESSION_SECRET || '').trim() || crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_PENDING_STATES = 1000;

const STATE_COOKIE_NAME = 'oauth_state_nonce';
const SESSION_COOKIE_NAME = 'zd_session';

function getEnvAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function getGoogleClientId(): string {
  return (process.env.GOOGLE_CLIENT_ID || '').trim();
}

function getGoogleClientSecret(): string {
  return (process.env.GOOGLE_CLIENT_SECRET || '').trim();
}

function getAppUrl(): string {
  // On Vercel, fall back to the deployment domain Vercel injects so Google
  // OAuth redirects and Stripe return URLs work even before APP_URL is set.
  // Setting APP_URL explicitly (custom domain) always wins.
  const vercelHost =
    (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || '').trim();
  const fallback = vercelHost ? `https://${vercelHost}` : `http://localhost:${PORT}`;
  const raw = (process.env['APP_URL'] || fallback).trim();
  return raw.replace(/\/+$/, '');
}

function getExpectedOrigin(): string {
  return new URL(getAppUrl()).origin;
}

function getRedirectUri(): string {
  return `${getAppUrl()}/auth/callback`;
}

function isAllowedRequestOrigin(originHeader: string | undefined): boolean {
  if (!originHeader) return false;
  try {
    return originHeader === getExpectedOrigin();
  } catch {
    return false;
  }
}

export type UserRole = 'admin' | 'customer' | 'partner' | 'rider';

interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

const USER_ROLES: UserRole[] = ['admin', 'customer', 'partner', 'rider'];
function parseRole(value: unknown): UserRole {
  return USER_ROLES.includes(value as UserRole) ? (value as UserRole) : 'customer';
}

interface StoredUser extends AuthUser {
  passwordHash: string;
  createdAt: string;
}

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
  authViaCookie?: boolean;
}

// ---------------------------------------------------------------------------
// Bounded globalThis OAuth State Store (Browser-Bound CSRF Protection)
// ---------------------------------------------------------------------------
interface PendingStateEntry {
  nonceHash: string;
  codeVerifier: string;
  expiresAt: number;
}

const globalOAuth = globalThis as typeof globalThis & {
  __zaikaOAuthStates?: Map<string, PendingStateEntry>;
};
const pendingStates = (globalOAuth.__zaikaOAuthStates ??= new Map());

function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function createOAuthState(): { state: string; nonce: string; codeChallenge: string } {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldest = pendingStates.keys().next().value;
    if (!oldest) break;
    pendingStates.delete(oldest);
  }
  const state = crypto.randomBytes(32).toString('hex');
  const nonce = crypto.randomBytes(32).toString('hex');
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    codeVerifier,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce, codeChallenge };
}

function consumeOAuthState(
  incomingState: string | undefined,
  cookieNonce: string | undefined
): string | null {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return null;

  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (
    expectedBuf.length !== actualBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return null;
  }
  return entry.codeVerifier;
}

function parseCookies(req: Request): Record<string, string> {
  const out: Record<string, string> = {};
  const header = req.headers.cookie;
  if (!header) return out;
  for (const pair of header.split(';')) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function cookieAttributes(): string {
  // Secure + SameSite=None is required for the OAuth popup inside an HTTPS
  // iframe, but browsers reject Secure cookies on plain http://localhost.
  // Use Lax without Secure for local development so Google sign-in works there.
  let isHttps = process.env.NODE_ENV === 'production';
  try {
    isHttps = new URL(getAppUrl()).protocol === 'https:';
  } catch {
    // keep production default above
  }
  return isHttps ? 'HttpOnly; Secure; SameSite=None' : 'HttpOnly; SameSite=Lax';
}

function setCookieHeader(
  res: Response,
  name: string,
  value: string,
  opts: { maxAge: number; path: string }
): void {
  const cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${opts.maxAge}; Path=${opts.path}; ${cookieAttributes()}`;
  res.append('Set-Cookie', cookie);
}

function clearCookieHeader(res: Response, name: string, cookiePath: string): void {
  const cookie = `${name}=; Max-Age=0; Path=${cookiePath}; ${cookieAttributes()}`;
  res.append('Set-Cookie', cookie);
}

function renderOAuthCallbackHtml(success: boolean, errorMessage?: string): string {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS' }
    : { type: 'OAUTH_AUTH_ERROR', error: errorMessage || 'Authentication failed' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Google sign-in successful. This window will close automatically.'
    : 'Google sign-in could not be completed. You can close this window and try again.';

  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>ZaikaDrop Sign-In</title></head>
  <body style="font-family:system-ui,sans-serif;padding:2rem;text-align:center;color:#0f172a;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}

// ---------------------------------------------------------------------------
// Neon PostgreSQL Pool (lazy initialization — no startup probes)
// ---------------------------------------------------------------------------
const hasNeon = NEON_DATABASE_URL.length > 0 && /^postgres(ql)?:\/\//i.test(NEON_DATABASE_URL);
const isVercel = Boolean(process.env.VERCEL);
const pool = hasNeon
  ? new Pool({
      connectionString: NEON_DATABASE_URL,
      ssl: { rejectUnauthorized: true },
      // Serverless: every warm instance holds its own pool, so keep it tiny
      // and use Neon's POOLED connection string (the "-pooler" host from
      // Neon Console -> Connect) in NEON_DATABASE_URL on Vercel.
      max: isVercel ? 1 : 10,
      idleTimeoutMillis: isVercel ? 10_000 : 30_000,
      connectionTimeoutMillis: 10_000,
    })
  : null;

if (process.env.NODE_ENV === 'production') {
  if (!(process.env.SESSION_SECRET || '').trim()) {
    console.warn(
      'WARNING: SESSION_SECRET is not set; sessions will reset on every restart/instance. Set a long random SESSION_SECRET in production.'
    );
  }
  if (!hasNeon) {
    console.warn(
      'WARNING: NEON_DATABASE_URL is not set; using in-memory storage, data will be lost and inconsistent across instances.'
    );
  }
}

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
          role TEXT NOT NULL DEFAULT 'customer'
            CHECK (role IN ('admin', 'customer', 'partner', 'rider')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      // Phase 2 migration for databases created before partner/rider roles.
      await pool.query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;`);
      await pool.query(
        `ALTER TABLE users ADD CONSTRAINT users_role_check
         CHECK (role IN ('admin', 'customer', 'partner', 'rider'));`
      );
      await pool.query(`
        CREATE TABLE IF NOT EXISTS restaurants (
          id TEXT PRIMARY KEY,
          owner_id TEXT,
          payload JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_restaurants_updated_at ON restaurants (updated_at DESC);`);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS orders (
          id TEXT PRIMARY KEY,
          user_id TEXT,
          user_email TEXT,
          status TEXT NOT NULL,
          rider_id TEXT,
          payment_status TEXT NOT NULL DEFAULT 'unpaid',
          payload JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_user_email ON orders (user_email);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);`);
      await pool.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS rider_id TEXT;`);
      await pool.query(
        `ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status TEXT NOT NULL DEFAULT 'unpaid';`
      );
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_rider_id ON orders (rider_id);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_restaurants_owner_id ON restaurants (owner_id);`);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

const memUsers = new Map<string, StoredUser>();
const memRestaurants = new Map<
  string,
  { ownerId: string | null; payload: Record<string, unknown> }
>();
const memOrders = new Map<
  string,
  { userId: string | null; userEmail: string | null; payload: Record<string, unknown> }
>();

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
  if (!salt || !hexKey || salt === 'oauth') return false;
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
      role: parseRole(parsed.role),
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
      role: parseRole(row.role),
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

async function upsertGoogleUser(email: string, displayName: string): Promise<AuthUser> {
  const existing = await findUserByEmail(email);
  if (existing) {
    return {
      id: existing.id,
      email: existing.email,
      displayName: existing.displayName || displayName,
      // Preserve an admin-assigned partner/rider role across Google sign-ins.
      role: email === ADMIN_EMAIL ? 'admin' : existing.role,
    };
  }
  const role: UserRole = email === ADMIN_EMAIL ? 'admin' : 'customer';
  const newUser: StoredUser = {
    id: `usr_g_${crypto.randomUUID()}`,
    email,
    displayName,
    passwordHash: 'oauth:google',
    role,
    createdAt: new Date().toISOString(),
  };
  await createUser(newUser);
  return { id: newUser.id, email: newUser.email, displayName: newUser.displayName, role };
}

async function isAdminConfigured(): Promise<boolean> {
  if (getEnvAdminPassword().length > 0) return true;
  const existingAdmin = await findUserByEmail(ADMIN_EMAIL);
  return Boolean(existingAdmin);
}

// ---------------------------------------------------------------------------
// Auth Middleware (Bearer token OR HttpOnly zd_session cookie + Origin CSRF)
// ---------------------------------------------------------------------------
function resolveAuthFromRequest(req: Request): { user: AuthUser | null; viaCookie: boolean } {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim();
    if (token) return { user: verifyToken(token), viaCookie: false };
  }
  const cookies = parseCookies(req);
  const cookieToken = cookies[SESSION_COOKIE_NAME];
  if (cookieToken) {
    return { user: verifyToken(cookieToken), viaCookie: true };
  }
  return { user: null, viaCookie: false };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const { user, viaCookie } = resolveAuthFromRequest(req);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  if (viaCookie && req.method !== 'GET' && req.method !== 'HEAD') {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }
  req.authUser = user;
  req.authViaCookie = viaCookie;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const { user, viaCookie } = resolveAuthFromRequest(req);
  if (!user || user.role !== 'admin' || user.email.toLowerCase() !== ADMIN_EMAIL) {
    res.status(403).json({ error: 'Admin access required.' });
    return;
  }
  if (viaCookie && req.method !== 'GET' && req.method !== 'HEAD') {
    if (!isAllowedRequestOrigin(req.headers.origin)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
  }
  req.authUser = user;
  req.authViaCookie = viaCookie;
  next();
}

function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const { user, viaCookie } = resolveAuthFromRequest(req);
    if (!user) {
      res.status(401).json({ error: 'Please sign in to continue.' });
      return;
    }
    if (!roles.includes(user.role)) {
      res.status(403).json({ error: 'You do not have access to this area.' });
      return;
    }
    if (viaCookie && req.method !== 'GET' && req.method !== 'HEAD') {
      if (!isAllowedRequestOrigin(req.headers.origin)) {
        res.status(403).json({ error: 'Invalid request origin.' });
        return;
      }
    }
    req.authUser = user;
    req.authViaCookie = viaCookie;
    next();
  };
}

// ---------------------------------------------------------------------------
// Phase 2 data helpers: users / restaurants / orders with role scoping.
// Payload JSON stays the source the frontend renders; owner_id, rider_id and
// payment_status are mirrored into columns for indexed, scoped queries.
// ---------------------------------------------------------------------------
interface RestaurantRecord {
  ownerId: string | null;
  payload: Record<string, unknown>;
}
interface OrderRecord {
  userId: string | null;
  userEmail: string | null;
  payload: Record<string, unknown>;
}

async function listUsers(): Promise<StoredUser[]> {
  if (pool) {
    await ensureSchema();
    const res = await pool.query(
      'SELECT id, email, display_name, password_hash, role, created_at FROM users ORDER BY created_at ASC'
    );
    return res.rows.map((row) => ({
      id: String(row.id),
      email: String(row.email),
      displayName: String(row.display_name),
      passwordHash: String(row.password_hash),
      role: parseRole(row.role),
      createdAt: String(row.created_at),
    }));
  }
  return Array.from(memUsers.values());
}

async function findUserById(id: string): Promise<StoredUser | null> {
  const users = await listUsers();
  return users.find((u) => u.id === id) ?? null;
}

async function updateUserRole(email: string, role: UserRole): Promise<boolean> {
  if (pool) {
    await ensureSchema();
    const res = await pool.query('UPDATE users SET role = $1 WHERE email = $2', [role, email]);
    return (res.rowCount ?? 0) > 0;
  }
  const user = memUsers.get(email);
  if (!user) return false;
  user.role = role;
  return true;
}

async function listRestaurants(): Promise<RestaurantRecord[]> {
  if (pool) {
    await ensureSchema();
    const res = await pool.query(
      'SELECT owner_id, payload FROM restaurants ORDER BY updated_at DESC'
    );
    return res.rows.map((r) => ({
      ownerId: r.owner_id ? String(r.owner_id) : null,
      payload: r.payload as Record<string, unknown>,
    }));
  }
  return Array.from(memRestaurants.values());
}

async function getRestaurant(id: string): Promise<RestaurantRecord | null> {
  if (pool) {
    await ensureSchema();
    const res = await pool.query('SELECT owner_id, payload FROM restaurants WHERE id = $1', [id]);
    const row = res.rows[0];
    return row
      ? { ownerId: row.owner_id ? String(row.owner_id) : null, payload: row.payload }
      : null;
  }
  return memRestaurants.get(id) ?? null;
}

async function saveRestaurant(
  id: string,
  ownerId: string | null,
  payload: Record<string, unknown>
): Promise<void> {
  const withOwner = { ...payload, ownerId };
  if (pool) {
    await ensureSchema();
    await pool.query(
      `INSERT INTO restaurants (id, owner_id, payload, updated_at)
       VALUES ($1, $2, $3::jsonb, NOW())
       ON CONFLICT (id) DO UPDATE
         SET owner_id = EXCLUDED.owner_id, payload = EXCLUDED.payload, updated_at = NOW()`,
      [id, ownerId, JSON.stringify(withOwner)]
    );
    return;
  }
  memRestaurants.set(id, { ownerId, payload: withOwner });
}

async function listOrders(): Promise<OrderRecord[]> {
  if (pool) {
    await ensureSchema();
    const res = await pool.query(
      'SELECT user_id, user_email, payload FROM orders ORDER BY created_at DESC'
    );
    return res.rows.map((r) => ({
      userId: r.user_id ? String(r.user_id) : null,
      userEmail: r.user_email ? String(r.user_email) : null,
      payload: r.payload as Record<string, unknown>,
    }));
  }
  return Array.from(memOrders.values());
}

async function getOrder(id: string): Promise<OrderRecord | null> {
  if (pool) {
    await ensureSchema();
    const res = await pool.query(
      'SELECT user_id, user_email, payload FROM orders WHERE id = $1',
      [id]
    );
    const row = res.rows[0];
    return row
      ? {
          userId: row.user_id ? String(row.user_id) : null,
          userEmail: row.user_email ? String(row.user_email) : null,
          payload: row.payload,
        }
      : null;
  }
  return memOrders.get(id) ?? null;
}

async function saveOrderPayload(id: string, payload: Record<string, unknown>): Promise<boolean> {
  const status = typeof payload.status === 'string' ? payload.status : 'confirmed';
  const riderId = typeof payload.riderId === 'string' ? payload.riderId : null;
  const paymentStatus =
    typeof payload.paymentStatus === 'string' ? payload.paymentStatus : 'unpaid';
  if (pool) {
    await ensureSchema();
    const res = await pool.query(
      `UPDATE orders
       SET status = $1, rider_id = $2, payment_status = $3,
           payload = $4::jsonb, updated_at = NOW()
       WHERE id = $5`,
      [status, riderId, paymentStatus, JSON.stringify(payload), id]
    );
    return (res.rowCount ?? 0) > 0;
  }
  const entry = memOrders.get(id);
  if (!entry) return false;
  entry.payload = payload;
  return true;
}

/** Who may see an order: its customer, admin, assigned rider, owning partner. */
async function canAccessOrder(user: AuthUser, order: OrderRecord): Promise<boolean> {
  if (user.role === 'admin') return true;
  if (order.userId === user.id || order.userEmail === user.email) return true;
  if (user.role === 'rider' && order.payload.riderId === user.id) return true;
  if (user.role === 'partner') {
    const restaurantId = order.payload.restaurantId;
    if (typeof restaurantId === 'string') {
      const restaurant = await getRestaurant(restaurantId);
      if (restaurant && restaurant.ownerId === user.id) return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Simple in-memory auth rate limiting (per instance; use a shared store if
// the app is ever scaled to multiple server instances)
// ---------------------------------------------------------------------------
const authAttempts = new Map<string, { count: number; resetAt: number }>();
function authRateLimit(req: Request, res: Response, next: NextFunction) {
  const key = `${req.ip || req.socket.remoteAddress || 'unknown'}:${req.path}`;
  const now = Date.now();
  const entry = authAttempts.get(key);
  if (!entry || entry.resetAt <= now) {
    authAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    next();
    return;
  }
  entry.count += 1;
  if (entry.count > 20) {
    res.status(429).json({ error: 'Too many attempts. Please try again in 15 minutes.' });
    return;
  }
  next();
}

async function checkDatabase(): Promise<boolean> {
  if (!pool) return false;
  try {
    await ensureSchema();
    await pool.query('SELECT 1');
    return true;
  } catch (err) {
    console.error('Database check failed:', err);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Express App
// ---------------------------------------------------------------------------
export const app = express();
app.set('trust proxy', 1); // Required behind AI Studio Nginx / Vercel proxy for Secure cookies
app.disable('x-powered-by');
app.use('/api/payments/stripe/webhook', express.raw({ type: 'application/json', limit: '1mb' }));
app.use(express.json({ limit: '2mb' }));

// Public bootstrap check
app.get('/api/health', async (_req: Request, res: Response) => {
  const databaseReady = await checkDatabase();
  res.status(hasNeon && !databaseReady ? 503 : 200).json({
    ok: !hasNeon || databaseReady,
    databaseConfigured: hasNeon,
    databaseReady,
  });
});

app.get('/api/auth/bootstrap-status', async (_req: Request, res: Response) => {
  const databaseReady = await checkDatabase();
  let adminConfigured = getEnvAdminPassword().length > 0;
  if (!adminConfigured && (!hasNeon || databaseReady)) {
    try {
      adminConfigured = await isAdminConfigured();
    } catch (err) {
      console.error('Bootstrap status error:', err);
    }
  }
  res.json({
    adminConfigured,
    adminUsesEnvSecret: getEnvAdminPassword().length > 0,
    googleConfigured: Boolean(getGoogleClientId() && getGoogleClientSecret()),
    databaseConfigured: hasNeon,
    databaseReady,
  });
});

// Restore cookie or bearer session seamlessly
app.get('/api/auth/session', (req: Request, res: Response) => {
  const { user } = resolveAuthFromRequest(req);
  if (!user) {
    res.json({ user: null, token: null });
    return;
  }
  res.json({ user, token: signToken(user) });
});

// ---------------------------------------------------------------------------
// Google OAuth 2.0 Popup Flow (Zero Firebase / Zero unauthorized-domain error)
// ---------------------------------------------------------------------------
app.get('/api/auth/google/url', (_req: Request, res: Response) => {
  const clientId = getGoogleClientId();
  const clientSecret = getGoogleClientSecret();
  if (!clientId || !clientSecret) {
    res.status(200).json({
      configured: false,
      redirectUri: getRedirectUri(),
      error: 'Google OAuth credentials are not configured yet.',
    });
    return;
  }

  const { state, nonce, codeChallenge } = createOAuthState();
  setCookieHeader(res, STATE_COOKIE_NAME, nonce, {
    maxAge: 600,
    path: '/auth/callback',
  });

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: getRedirectUri(),
    response_type: 'code',
    scope: 'openid email profile',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });

  res.json({
    configured: true,
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
  });
});

async function handleGoogleCallback(req: Request, res: Response) {
  const code = typeof req.query.code === 'string' ? req.query.code : '';
  const state = typeof req.query.state === 'string' ? req.query.state : '';
  const providerError = typeof req.query.error === 'string' ? req.query.error : '';
  const cookies = parseCookies(req);
  const nonceCookie = cookies[STATE_COOKIE_NAME];

  clearCookieHeader(res, STATE_COOKIE_NAME, '/auth/callback');

  if (providerError || !code) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Google sign-in was cancelled.'));
    return;
  }

  const codeVerifier = consumeOAuthState(state, nonceCookie);
  if (!codeVerifier) {
    res
      .status(400)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Sign-in session expired. Please try again.'));
    return;
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: getGoogleClientId(),
        client_secret: getGoogleClientSecret(),
        redirect_uri: getRedirectUri(),
        grant_type: 'authorization_code',
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenRes.ok) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Google token verification failed.'));
      return;
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Could not complete Google sign-in.'));
      return;
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!profileRes.ok) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'Could not fetch Google profile.'));
      return;
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
      email_verified?: boolean;
    };
    const email = normalizeEmail(profile.email);
    if (!email || !profile.email_verified) {
      res
        .status(400)
        .type('html')
        .send(renderOAuthCallbackHtml(false, 'A verified Google email is required.'));
      return;
    }

    const displayName =
      typeof profile.name === 'string' && profile.name.trim()
        ? profile.name.trim().slice(0, 80)
        : email.split('@')[0];

    const authUser = await upsertGoogleUser(email, displayName);
    const sessionToken = signToken(authUser);
    setCookieHeader(res, SESSION_COOKIE_NAME, sessionToken, {
      maxAge: Math.floor(TOKEN_TTL_MS / 1000),
      path: '/',
    });

    res.status(200).type('html').send(renderOAuthCallbackHtml(true));
  } catch (err) {
    console.error('Google OAuth callback error:', err);
    res
      .status(500)
      .type('html')
      .send(renderOAuthCallbackHtml(false, 'Google sign-in encountered an error.'));
  }
}

app.get('/auth/callback', (req, res) => void handleGoogleCallback(req, res));
app.get('/auth/callback/', (req, res) => void handleGoogleCallback(req, res));

// Logout clears HttpOnly session cookie (CSRF Origin check when cookie-based)
app.post('/api/auth/logout', (req: Request, res: Response) => {
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE_NAME] && !isAllowedRequestOrigin(req.headers.origin)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  clearCookieHeader(res, SESSION_COOKIE_NAME, '/');
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Email & Password Auth Routes
// ---------------------------------------------------------------------------
app.post('/api/auth/signup', authRateLimit, async (req: Request, res: Response) => {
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
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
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
    if ((err as { code?: string })?.code === '23505') {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }
    console.error('Signup error:', err);
    res.status(500).json({ error: 'Unable to create account right now. Please try again.' });
  }
});

app.post('/api/auth/setup-admin', authRateLimit, async (req: Request, res: Response) => {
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

app.post('/api/auth/login', authRateLimit, async (req: Request, res: Response) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter both email and password.' });
      return;
    }

    const envAdminPassword = getEnvAdminPassword();
    if (email === ADMIN_EMAIL && envAdminPassword.length > 0) {
      if (!verifyPlainSecret(password, envAdminPassword)) {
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
      role: stored.email === ADMIN_EMAIL ? 'admin' : stored.role,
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
// Admin user management (partner / rider accounts are created by admin only;
// public signup always creates a customer, so nobody can self-promote)
// ---------------------------------------------------------------------------
function publicUser(user: StoredUser) {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    createdAt: user.createdAt,
  };
}

app.get('/api/admin/users', requireAdmin, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await listUsers();
    res.json({ users: users.map(publicUser) });
  } catch (err) {
    console.error('List users error:', err);
    res.status(500).json({ error: 'Unable to load users.' });
  }
});

app.post('/api/admin/users', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const role = parseRole(req.body?.role);
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 80)
        : email.split('@')[0];
    if (!isValidEmail(email) || email === ADMIN_EMAIL) {
      res.status(400).json({ error: 'A valid, non-admin email is required.' });
      return;
    }
    if (role === 'admin') {
      res.status(400).json({ error: 'Admin accounts are created via admin setup, not here.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }
    if (await findUserByEmail(email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    const newUser: StoredUser = {
      id: `usr_${crypto.randomUUID()}`,
      email,
      displayName,
      passwordHash: hashPassword(password),
      role,
      createdAt: new Date().toISOString(),
    };
    await createUser(newUser);
    res.status(201).json({ user: publicUser(newUser) });
  } catch (err) {
    if ((err as { code?: string })?.code === '23505') {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    console.error('Create user error:', err);
    res.status(500).json({ error: 'Unable to create user.' });
  }
});

app.patch(
  '/api/admin/users/:id/role',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const role = parseRole(req.body?.role);
      if (role === 'admin') {
        res.status(400).json({ error: 'Admin role cannot be assigned here.' });
        return;
      }
      const target = await findUserById(id);
      if (!target) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      if (target.email === ADMIN_EMAIL) {
        res.status(400).json({ error: 'The admin account role cannot be changed.' });
        return;
      }
      await updateUserRole(target.email, role);
      res.json({ user: { ...publicUser(target), role } });
    } catch (err) {
      console.error('Update user role error:', err);
      res.status(500).json({ error: 'Unable to update role.' });
    }
  }
);

// ---------------------------------------------------------------------------
// Restaurants API
// ---------------------------------------------------------------------------
app.get('/api/restaurants', async (_req: Request, res: Response) => {
  try {
    const records = await listRestaurants();
    res.json({ restaurants: records.map((r) => r.payload) });
  } catch (err) {
    console.error('Fetch restaurants error:', err);
    res.status(500).json({ error: 'Unable to load restaurants.' });
  }
});

/** Partner's own restaurants only (admin sees all). Customers/riders: 403. */
app.get(
  '/api/partner/restaurants',
  requireRole('partner', 'admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const records = await listRestaurants();
      const mine =
        req.authUser!.role === 'admin'
          ? records
          : records.filter((r) => r.ownerId === req.authUser!.id);
      res.json({ restaurants: mine.map((r) => r.payload) });
    } catch (err) {
      console.error('Fetch partner restaurants error:', err);
      res.status(500).json({ error: 'Unable to load restaurants.' });
    }
  }
);

/**
 * Create/update a restaurant. Admin may manage any (and assign ownerId);
 * a partner may create their own and edit only restaurants they own.
 */
app.post(
  '/api/restaurants',
  requireRole('admin', 'partner'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const rest = req.body as Record<string, unknown> | undefined;
      const id = typeof rest?.id === 'string' ? rest.id.trim() : '';
      const name = typeof rest?.name === 'string' ? rest.name.trim() : '';
      if (!id || !name) {
        res.status(400).json({ error: 'Valid restaurant id and name are required.' });
        return;
      }
      const existing = await getRestaurant(id);
      let ownerId: string | null;
      if (user.role === 'partner') {
        if (existing && existing.ownerId !== user.id) {
          res.status(403).json({ error: 'You can only edit your own restaurant.' });
          return;
        }
        ownerId = user.id;
      } else {
        ownerId =
          typeof rest?.ownerId === 'string' && rest.ownerId.trim()
            ? rest.ownerId.trim()
            : existing?.ownerId ?? null;
      }
      const payload = { ...(rest as Record<string, unknown>), id, ownerId };
      await saveRestaurant(id, ownerId, payload);
      res.status(existing ? 200 : 201).json({ restaurant: payload });
    } catch (err) {
      console.error('Save restaurant error:', err);
      res.status(500).json({ error: 'Unable to save restaurant.' });
    }
  }
);

app.delete('/api/restaurants/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'Restaurant id is required.' });
      return;
    }
    if (pool) {
      await ensureSchema();
      const deleted = await pool.query('DELETE FROM restaurants WHERE id = $1', [id]);
      if (deleted.rowCount === 0) {
        res.status(404).json({ error: 'Restaurant not found.' });
        return;
      }
    } else if (!memRestaurants.delete(id)) {
      res.status(404).json({ error: 'Restaurant not found.' });
      return;
    }
    res.json({ deleted: true, id });
  } catch (err) {
    console.error('Delete restaurant error:', err);
    res.status(500).json({ error: 'Unable to delete restaurant.' });
  }
});

// ---------------------------------------------------------------------------
// Orders API (role-scoped: customer = own, partner = own restaurants',
// rider = assigned, admin = all)
// ---------------------------------------------------------------------------
app.get('/api/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.authUser!;
    const all = await listOrders();
    let visible: OrderRecord[];
    if (user.role === 'admin') {
      visible = all;
    } else if (user.role === 'rider') {
      visible = all.filter((o) => o.payload.riderId === user.id);
    } else if (user.role === 'partner') {
      const mine = new Set(
        (await listRestaurants())
          .filter((r) => r.ownerId === user.id)
          .map((r) => String(r.payload.id))
      );
      visible = all.filter((o) => mine.has(String(o.payload.restaurantId)));
    } else {
      visible = all.filter((o) => o.userId === user.id || o.userEmail === user.email);
    }
    res.json({ orders: visible.map((o) => o.payload) });
  } catch (err) {
    console.error('Fetch orders error:', err);
    res.status(500).json({ error: 'Unable to load orders.' });
  }
});

app.get('/api/orders/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const order = await getOrder(String(req.params.id || '').trim());
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (!(await canAccessOrder(req.authUser!, order))) {
      res.status(403).json({ error: 'You do not have access to this order.' });
      return;
    }
    res.json({ order: order.payload });
  } catch (err) {
    console.error('Fetch order error:', err);
    res.status(500).json({ error: 'Unable to load order.' });
  }
});

app.post('/api/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const order = req.body as Record<string, unknown> | undefined;
    const id = typeof order?.id === 'string' ? order.id.trim() : '';
    // New orders always start as confirmed and unpaid; clients cannot create
    // an already-delivered/paid order, assign themselves a rider, or
    // overwrite somebody else's order.
    const status = 'confirmed';
    const items = Array.isArray(order?.items) ? order.items : [];
    const total = typeof order?.total === 'number' ? order.total : NaN;
    const customerName = typeof order?.customerName === 'string' ? order.customerName.trim() : '';
    const customerPhone = typeof order?.customerPhone === 'string' ? order.customerPhone.trim() : '';
    const address = typeof order?.address === 'string' ? order.address.trim() : '';
    if (
      !id ||
      id.length > 64 ||
      items.length === 0 ||
      items.length > 100 ||
      !Number.isFinite(total) ||
      total < 0 ||
      !customerName ||
      !customerPhone ||
      !address
    ) {
      res.status(400).json({ error: 'Valid order data is required.' });
      return;
    }
    const {
      riderId: _riderId,
      riderEmail: _riderEmail,
      riderName: _riderName,
      riderLocation: _riderLocation,
      paymentStatus: _paymentStatus,
      stripeSessionId: _stripeSessionId,
      ...clientOrder
    } = order as Record<string, unknown>;
    const safeOrder: Record<string, unknown> = {
      ...clientOrder,
      id,
      status,
      paymentStatus: 'unpaid',
    };
    const userId = req.authUser?.id ?? null;
    const userEmail = req.authUser?.email ?? null;
    if (pool) {
      await ensureSchema();
      const inserted = await pool.query(
        `INSERT INTO orders (id, user_id, user_email, status, payment_status, payload, created_at, updated_at)
         VALUES ($1, $2, $3, $4, 'unpaid', $5::jsonb, NOW(), NOW())
         ON CONFLICT (id) DO NOTHING
         RETURNING id`,
        [id, userId, userEmail, status, JSON.stringify(safeOrder)]
      );
      if (inserted.rowCount === 0) {
        res.status(409).json({ error: 'An order with this id already exists.' });
        return;
      }
    } else {
      if (memOrders.has(id)) {
        res.status(409).json({ error: 'An order with this id already exists.' });
        return;
      }
      memOrders.set(id, { userId, userEmail, payload: safeOrder });
    }
    res.status(201).json({ order: safeOrder });
  } catch (err) {
    console.error('Create order error:', err);
    res.status(500).json({ error: 'Unable to save order.' });
  }
});

const ORDER_STATUSES = ['confirmed', 'preparing', 'picked_up', 'delivered', 'declined'] as const;
type OrderStatusValue = (typeof ORDER_STATUSES)[number];
/** Forward-only transitions for partner/rider; admin may override. */
const NEXT_TRANSITIONS: Record<OrderStatusValue, OrderStatusValue[]> = {
  confirmed: ['preparing', 'picked_up', 'declined'],
  preparing: ['picked_up', 'declined'],
  picked_up: ['delivered'],
  delivered: [],
  declined: [],
};

app.patch(
  '/api/orders/:id/status',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const id = String(req.params.id || '').trim();
      const status = typeof req.body?.status === 'string' ? req.body.status : '';
      if (!id || !ORDER_STATUSES.includes(status as OrderStatusValue)) {
        res.status(400).json({ error: 'Valid order id and status are required.' });
        return;
      }
      const order = await getOrder(id);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      const current = String(order.payload.status || 'confirmed') as OrderStatusValue;
      if (user.role === 'customer') {
        res.status(403).json({ error: 'Customers cannot change order status.' });
        return;
      }
      if (user.role === 'partner') {
        const restaurantId = order.payload.restaurantId;
        const restaurant =
          typeof restaurantId === 'string' ? await getRestaurant(restaurantId) : null;
        if (!restaurant || restaurant.ownerId !== user.id) {
          res.status(403).json({ error: 'This order is not for your restaurant.' });
          return;
        }
        if (status === 'delivered') {
          res.status(403).json({ error: 'Only the assigned rider can mark an order delivered.' });
          return;
        }
      }
      if (user.role === 'rider') {
        if (order.payload.riderId !== user.id) {
          res.status(403).json({ error: 'This order is not assigned to you.' });
          return;
        }
        if (status !== 'picked_up' && status !== 'delivered') {
          res.status(403).json({ error: 'Riders can only mark picked up or delivered.' });
          return;
        }
      }
      if (
        user.role !== 'admin' &&
        status !== current &&
        !NEXT_TRANSITIONS[current]?.includes(status as OrderStatusValue)
      ) {
        res.status(409).json({ error: `Order cannot move from ${current} to ${status}.` });
        return;
      }
      await saveOrderPayload(id, { ...order.payload, status });
      res.json({ updated: true, id, status });
    } catch (err) {
      console.error('Update order status error:', err);
      res.status(500).json({ error: 'Unable to update order status.' });
    }
  }
);

/** Admin assigns a rider (by riderId or riderEmail) to an order. */
app.patch(
  '/api/orders/:id/assign-rider',
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const riderId = typeof req.body?.riderId === 'string' ? req.body.riderId.trim() : '';
      const riderEmail = normalizeEmail(req.body?.riderEmail);
      const order = await getOrder(id);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      const rider = riderId
        ? await findUserById(riderId)
        : riderEmail
          ? await findUserByEmail(riderEmail)
          : null;
      if (!rider || rider.role !== 'rider') {
        res.status(400).json({ error: 'A valid rider account is required.' });
        return;
      }
      const payload = {
        ...order.payload,
        riderId: rider.id,
        riderEmail: rider.email,
        riderName: rider.displayName,
      };
      await saveOrderPayload(id, payload);
      res.json({ updated: true, id, riderId: rider.id, riderName: rider.displayName });
    } catch (err) {
      console.error('Assign rider error:', err);
      res.status(500).json({ error: 'Unable to assign rider.' });
    }
  }
);

// ---------------------------------------------------------------------------
// Rider GPS: assigned rider (or admin) posts location; only the order's
// customer / admin / assigned rider / owning partner can read it.
// ---------------------------------------------------------------------------
app.post(
  '/api/orders/:id/location',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const id = String(req.params.id || '').trim();
      const lat = typeof req.body?.lat === 'number' ? req.body.lat : NaN;
      const lng = typeof req.body?.lng === 'number' ? req.body.lng : NaN;
      const accuracy = typeof req.body?.accuracy === 'number' ? req.body.accuracy : undefined;
      if (!Number.isFinite(lat) || lat < -90 || lat > 90 || !Number.isFinite(lng) || lng < -180 || lng > 180) {
        res.status(400).json({ error: 'Valid lat/lng coordinates are required.' });
        return;
      }
      const order = await getOrder(id);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      const isAssignedRider = user.role === 'rider' && order.payload.riderId === user.id;
      if (!isAssignedRider && user.role !== 'admin') {
        res.status(403).json({ error: 'Only the assigned rider can share location for this order.' });
        return;
      }
      const riderLocation = {
        lat,
        lng,
        ...(accuracy !== undefined && Number.isFinite(accuracy) ? { accuracy } : {}),
        updatedAt: new Date().toISOString(),
      };
      await saveOrderPayload(id, { ...order.payload, riderLocation });
      res.json({ updated: true, id, riderLocation });
    } catch (err) {
      console.error('Update rider location error:', err);
      res.status(500).json({ error: 'Unable to save location.' });
    }
  }
);

app.get(
  '/api/orders/:id/location',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = String(req.params.id || '').trim();
      const order = await getOrder(id);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      if (!(await canAccessOrder(req.authUser!, order))) {
        res.status(403).json({ error: 'You do not have access to this order.' });
        return;
      }
      const location = order.payload.riderLocation ?? null;
      res.json({ id, location, simulated: !location });
    } catch (err) {
      console.error('Fetch rider location error:', err);
      res.status(500).json({ error: 'Unable to load location.' });
    }
  }
);

// ---------------------------------------------------------------------------
// Stripe Checkout skeleton — buyer supplies STRIPE_SECRET_KEY +
// STRIPE_WEBHOOK_SECRET. Without keys, card checkout is cleanly disabled
// and COD / Raast / wallets keep working exactly as before.
// ---------------------------------------------------------------------------
function getStripeSecretKey(): string {
  return (process.env.STRIPE_SECRET_KEY || '').trim();
}
function getStripeWebhookSecret(): string {
  return (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
}
const ZERO_DECIMAL_CURRENCIES = new Set([
  'bif', 'clp', 'djf', 'gnf', 'jpy', 'kmf', 'krw', 'mga', 'pyg', 'rwf',
  'ugx', 'vnd', 'vuv', 'xaf', 'xof', 'xpf',
]);

app.get('/api/payments/stripe/status', (_req: Request, res: Response) => {
  res.json({ configured: Boolean(getStripeSecretKey()) });
});

app.post(
  '/api/orders/:id/stripe-checkout',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const secretKey = getStripeSecretKey();
      if (!secretKey) {
        res.status(503).json({
          error:
            'Card payments are not configured yet. The store owner must add STRIPE_SECRET_KEY (see docs/SELLING.md).',
          code: 'stripe_not_configured',
        });
        return;
      }
      const id = String(req.params.id || '').trim();
      const order = await getOrder(id);
      if (!order) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      const user = req.authUser!;
      const isOwner = order.userId === user.id || order.userEmail === user.email;
      if (!isOwner && user.role !== 'admin') {
        res.status(403).json({ error: 'You can only pay for your own order.' });
        return;
      }
      if (order.payload.paymentStatus === 'paid') {
        res.status(409).json({ error: 'This order is already paid.' });
        return;
      }
      const total = typeof order.payload.total === 'number' ? order.payload.total : NaN;
      if (!Number.isFinite(total) || total <= 0) {
        res.status(400).json({ error: 'Order total is not payable.' });
        return;
      }
      const requestedCurrency =
        typeof req.body?.currency === 'string' ? req.body.currency.trim().toLowerCase() : '';
      const currency = (
        (process.env.STRIPE_CURRENCY || '').trim().toLowerCase() ||
        (/^[a-z]{3}$/.test(requestedCurrency) ? requestedCurrency : 'pkr')
      );
      const unitAmount = ZERO_DECIMAL_CURRENCIES.has(currency)
        ? Math.round(total)
        : Math.round(total * 100);
      const appUrl = getAppUrl();
      const form = new URLSearchParams({
        mode: 'payment',
        success_url: `${appUrl}/?payment=success&order=${encodeURIComponent(id)}`,
        cancel_url: `${appUrl}/?payment=cancelled&order=${encodeURIComponent(id)}`,
        client_reference_id: id,
        'metadata[order_id]': id,
        'payment_intent_data[metadata][order_id]': id,
        'line_items[0][quantity]': '1',
        'line_items[0][price_data][currency]': currency,
        'line_items[0][price_data][unit_amount]': String(unitAmount),
        'line_items[0][price_data][product_data][name]': `Order ${id}`,
      });
      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      const session = (await stripeRes.json().catch(() => null)) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      } | null;
      if (!stripeRes.ok || !session?.url) {
        console.error('Stripe checkout error:', session?.error?.message || stripeRes.status);
        res.status(502).json({ error: 'Unable to start card checkout. Please try another payment method.' });
        return;
      }
      await saveOrderPayload(id, {
        ...order.payload,
        paymentStatus: 'pending',
        stripeSessionId: session.id,
      });
      res.json({ url: session.url, sessionId: session.id });
    } catch (err) {
      console.error('Stripe checkout error:', err);
      res.status(500).json({ error: 'Unable to start card checkout.' });
    }
  }
);

function verifyStripeSignature(rawBody: Buffer, header: string, secret: string): boolean {
  const parts = Object.fromEntries(
    header.split(',').map((kv) => {
      const idx = kv.indexOf('=');
      return [kv.slice(0, idx).trim(), kv.slice(idx + 1).trim()];
    })
  );
  const timestamp = Number(parts.t);
  const signature = parts.v1;
  if (!timestamp || !signature) return false;
  if (Math.abs(Date.now() / 1000 - timestamp) > 300) return false;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody.toString('utf8')}`)
    .digest('hex');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

app.post('/api/payments/stripe/webhook', async (req: Request, res: Response) => {
  const webhookSecret = getStripeWebhookSecret();
  if (!webhookSecret) {
    res.status(503).json({ error: 'Stripe webhook is not configured.' });
    return;
  }
  const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.from('');
  const signatureHeader = req.headers['stripe-signature'];
  if (
    typeof signatureHeader !== 'string' ||
    !verifyStripeSignature(rawBody, signatureHeader, webhookSecret)
  ) {
    res.status(400).json({ error: 'Invalid Stripe signature.' });
    return;
  }
  try {
    const event = JSON.parse(rawBody.toString('utf8')) as {
      type?: string;
      data?: {
        object?: {
          id?: string;
          client_reference_id?: string;
          payment_status?: string;
          metadata?: { order_id?: string };
        };
      };
    };
    const obj = event.data?.object;
    const orderId = obj?.metadata?.order_id || obj?.client_reference_id || '';
    if (orderId) {
      const order = await getOrder(orderId);
      if (order) {
        if (
          event.type === 'checkout.session.completed' &&
          obj?.payment_status === 'paid'
        ) {
          await saveOrderPayload(orderId, {
            ...order.payload,
            paymentStatus: 'paid',
            stripeSessionId: obj.id ?? order.payload.stripeSessionId,
          });
        } else if (
          event.type === 'checkout.session.expired' ||
          event.type === 'payment_intent.payment_failed'
        ) {
          if (order.payload.paymentStatus !== 'paid') {
            await saveOrderPayload(orderId, { ...order.payload, paymentStatus: 'failed' });
          }
        }
      }
    }
    res.json({ received: true });
  } catch (err) {
    console.error('Stripe webhook error:', err);
    res.status(400).json({ error: 'Unable to process webhook.' });
  }
});

// ---------------------------------------------------------------------------
// Vite Dev Middleware or Static Production Build
// ---------------------------------------------------------------------------
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    // Indirect specifier: Vite is dev-only and must stay out of the
    // Vercel serverless function bundle that imports this module.
    const viteModule = 'vite';
    const { createServer: createViteServer } = await import(/* @vite-ignore */ viteModule);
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

// Only listen when this file is run directly (bun run dev / bun run start).
// On Vercel, api/index.ts imports `app` as a serverless function instead,
// and Vercel serves the static dist/ build itself.
const isDirectRun = process.argv[1]
  ? import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
  : false;
if (isDirectRun && !isVercel) {
  void startServer();
}

export default app;
