// Vercel serverless entry point.
//
// vercel.json rewrites /api/* and /auth/* to this function; the Express
// app in ../server.ts handles the original paths (/api/health,
// /auth/callback, ...). The static frontend in dist/ is served by Vercel
// directly and never reaches this function.
//
// Required Vercel env vars: NEON_DATABASE_URL (Neon pooled connection
// string), SESSION_SECRET, APP_URL. See README "Deploy on Vercel".
import { app } from '../server.js';

export default app;
