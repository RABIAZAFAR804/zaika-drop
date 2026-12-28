import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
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
  const raw = (process.env['APP_URL'] || `http://localhost:${PORT}`).trim();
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
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_restaurants_updated_at ON restaurants (updated_at DESC);`);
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
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders (user_id);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_user_email ON orders (user_email);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders (created_at DESC);`);
      await pool.query(`CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);`);
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}

const memUsers = new Map<string, StoredUser>();
const memRestaurants = new Map<string, Record<string, unknown>>();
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

async function upsertGoogleUser(email: string, displayName: string): Promise<AuthUser> {
  const role: 'admin' | 'customer' = email === ADMIN_EMAIL ? 'admin' : 'customer';
  const existing = await findUserByEmail(email);
  if (existing) {
    return {
      id: existing.id,
      email: existing.email,
      displayName: existing.displayName || displayName,
      role,
    };
  }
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
const app = express();
app.set('trust proxy', 1); // Required behind AI Studio Nginx reverse proxy for Secure cookies
app.disable('x-powered-by');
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

app.post('/api/orders', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const order = req.body as Record<string, unknown> | undefined;
    const id = typeof order?.id === 'string' ? order.id.trim() : '';
    // New orders always start as confirmed; clients cannot create an order
    // that is already delivered/declined or overwrite somebody else's order.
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
    const safeOrder = { ...order, id, status };
    const userId = req.authUser?.id ?? null;
    const userEmail = req.authUser?.email ?? null;
    if (pool) {
      await ensureSchema();
      const inserted = await pool.query(
        `INSERT INTO orders (id, user_id, user_email, status, payload, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5::jsonb, NOW(), NOW())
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
      const updated = await pool.query(
        `UPDATE orders
         SET status = $1,
             payload = jsonb_set(payload, '{status}', to_jsonb($1::text), true),
             updated_at = NOW()
         WHERE id = $2`,
        [status, id]
      );
      if (updated.rowCount === 0) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
    } else {
      const entry = memOrders.get(id);
      if (!entry) {
        res.status(404).json({ error: 'Order not found.' });
        return;
      }
      entry.payload = { ...entry.payload, status };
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

  if (process.env.NODE_ENV === 'production' && !(process.env.SESSION_SECRET || '').trim()) {
    console.warn('WARNING: SESSION_SECRET is not set; sessions will reset on every restart.');
  }
  if (process.env.NODE_ENV === 'production' && !hasNeon) {
    console.warn('WARNING: NEON_DATABASE_URL is not set; data will be lost on restart.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `ZaikaDrop server running on http://0.0.0.0:${PORT} (${hasNeon ? 'Neon PostgreSQL' : 'In-memory preview fallback'})`
    );
  });
}

void startServer();
