import crypto from 'node:crypto';
import {
  PLANS,
  createProfileForUser,
  currentMonthKey,
  db,
  generateApiKey,
  hashPassword,
} from './db.js';
import { verifySupabaseAccessToken } from './supabase.js';

const SESSION_SECRET =
  process.env.SHIELDDNS_SECRET || 'shielddns-local-dev-secret-change-in-production-9f8e7d6c';
const COOKIE_NAME = 'sdns_session';

export function signToken(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function setSessionCookie(res, userId) {
  const token = signToken({
    uid: userId,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 14,
  });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24 * 14,
    path: '/',
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

function findOrProvisionSupabaseUser(sbUser) {
  const email = String(sbUser.email || '').trim().toLowerCase();
  if (!email) return null;

  let user = db
    .prepare('SELECT id, email, name, plan, monthly_quota, api_key, created_at FROM users WHERE email = ?')
    .get(email);

  if (!user) {
    const displayName = sbUser.user_metadata?.name || email.split('@')[0];
    const info = db
      .prepare('INSERT INTO users (email, name, password_hash, plan, monthly_quota, api_key) VALUES (?, ?, ?, ?, ?, ?)')
      .run(
        email,
        String(displayName).trim(),
        hashPassword(crypto.randomBytes(24).toString('hex')),
        'free',
        PLANS.free.quota,
        generateApiKey()
      );
    const userId = Number(info.lastInsertRowid);
    createProfileForUser(userId, 'Default Router');
    db.prepare(
      'INSERT INTO invoices (id, user_id, plan, amount_cents, status, period) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(`INV-${currentMonthKey().replace('-', '')}-${userId}`, userId, 'free', 0, 'paid', currentMonthKey());

    user = db
      .prepare('SELECT id, email, name, plan, monthly_quota, api_key, created_at FROM users WHERE id = ?')
      .get(userId);
  }

  return user;
}

export async function requireAuth(req, res, next) {
  let user = null;
  let authProvider = 'local';

  // 1. Check Supabase Bearer JWT (Authorization: Bearer <token>)
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const sbUser = await verifySupabaseAccessToken(token);
    if (sbUser) {
      user = findOrProvisionSupabaseUser(sbUser);
      authProvider = 'supabase';
    }
  }

  // 2. Check API Key header (X-Api-Key)
  if (!user) {
    const apiKey = req.headers['x-api-key'];
    if (apiKey && typeof apiKey === 'string') {
      user = db
        .prepare('SELECT id, email, name, plan, monthly_quota, api_key, created_at FROM users WHERE api_key = ?')
        .get(apiKey.trim());
      if (user) authProvider = 'apikey';
    }
  }

  // 3. Check signed local session cookie
  if (!user) {
    const token = req.cookies?.[COOKIE_NAME];
    const payload = verifyToken(token);
    if (payload?.uid) {
      user = db
        .prepare('SELECT id, email, name, plan, monthly_quota, api_key, created_at FROM users WHERE id = ?')
        .get(payload.uid);
    }
  }

  if (!user) {
    return res.status(401).json({ error: 'Unauthorized. Silakan login terlebih dahulu.' });
  }

  req.user = user;
  req.authProvider = authProvider;
  next();
}
