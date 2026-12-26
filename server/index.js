import './supabase.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { clearSessionCookie, requireAuth, setSessionCookie } from './auth.js';
import { getSupabaseStatus } from './supabase.js';
import { getBlocklistSummaries, syncRemoteBlocklist } from './blocklists.js';
import {
  PLANS,
  createProfileForUser,
  currentMonthKey,
  db,
  generateApiKey,
  getProfileById,
  getUserUsage,
  hashPassword,
  verifyPassword,
} from './db.js';
import {
  clearProfileCache,
  processDnsJsonQuery,
  processDnsWireQuery,
  startUdpDnsServer,
} from './dnsEngine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(cookieParser());

// Raw binary parser for RFC 8484 DoH POST (application/dns-message)
app.use(
  express.raw({
    type: 'application/dns-message',
    limit: '64kb',
  })
);
app.use(express.json({ limit: '1mb' }));

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) return fwd.split(',')[0].trim();
  return (req.socket?.remoteAddress || '').replace(/^::ffff:/, '');
}

function sanitizeUser(user) {
  const usage = getUserUsage(user.id);
  const profiles = db
    .prepare('SELECT id, name, created_at FROM profiles WHERE user_id = ? ORDER BY created_at ASC')
    .all(user.id);
  const invoices = db
    .prepare('SELECT * FROM invoices WHERE user_id = ? ORDER BY created_at DESC LIMIT 20')
    .all(user.id);
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    plan: user.plan,
    monthlyQuota: user.monthly_quota,
    apiKey: user.api_key,
    createdAt: user.created_at,
    usage,
    profiles,
    invoices,
  };
}

// ============================================================================
// AUTH & ACCOUNT API (Matching my.nextdns.io/account)
// ============================================================================

app.post('/api/auth/register', (req, res) => {
  const { email, password, name = '' } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: 'Format email tidak valid.' });
  }
  if (!password || String(password).length < 6) {
    return res.status(400).json({ error: 'Password minimal 6 karakter.' });
  }
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    return res.status(409).json({ error: 'Email sudah terdaftar. Silakan login.' });
  }

  const info = db
    .prepare('INSERT INTO users (email, name, password_hash, plan, monthly_quota, api_key) VALUES (?, ?, ?, ?, ?, ?)')
    .run(
      cleanEmail,
      String(name || cleanEmail.split('@')[0]).trim(),
      hashPassword(String(password)),
      'free',
      PLANS.free.quota,
      generateApiKey()
    );
  const userId = Number(info.lastInsertRowid);
  createProfileForUser(userId, 'Default');
  db.prepare(
    'INSERT INTO invoices (id, user_id, plan, amount_cents, status, period) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(`INV-${currentMonthKey().replace('-', '')}-${userId}`, userId, 'free', 0, 'paid', currentMonthKey());

  setSessionCookie(res, userId);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  return res.status(201).json({ user: sanitizeUser(user), plans: PLANS });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const cleanEmail = String(email || '').trim().toLowerCase();
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
  if (!user || !verifyPassword(String(password || ''), user.password_hash)) {
    return res.status(401).json({ error: 'Email atau password salah.' });
  }
  setSessionCookie(res, user.id);
  return res.json({ user: sanitizeUser(user), plans: PLANS });
});

app.post('/api/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/account', requireAuth, (req, res) => {
  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({
    user: sanitizeUser(freshUser),
    plans: PLANS,
    serverInfo: {
      httpPort: PORT,
      udpPort: Number(process.env.DNS_UDP_PORT || 5354),
      supabase: getSupabaseStatus(),
      authProvider: req.authProvider || 'local',
    },
  });
});

app.patch('/api/account', requireAuth, (req, res) => {
  const { email, name } = req.body || {};
  const updates = [];
  const params = [];
  if (typeof email === 'string' && email.trim()) {
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Format email tidak valid.' });
    }
    const conflict = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(cleanEmail, req.user.id);
    if (conflict) return res.status(409).json({ error: 'Email sudah digunakan akun lain.' });
    updates.push('email = ?');
    params.push(cleanEmail);
  }
  if (typeof name === 'string') {
    updates.push('name = ?');
    params.push(name.trim());
  }
  if (updates.length > 0) {
    params.push(req.user.id);
    db.prepare(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`).run(...params);
  }
  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(freshUser) });
});

app.post('/api/account/password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  const fullUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  if (!verifyPassword(String(currentPassword || ''), fullUser.password_hash)) {
    return res.status(400).json({ error: 'Password saat ini salah.' });
  }
  if (!newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Password baru minimal 6 karakter.' });
  }
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(newPassword)), req.user.id);
  res.json({ ok: true, message: 'Password berhasil diperbarui.' });
});

app.post('/api/account/plan', requireAuth, (req, res) => {
  const { plan } = req.body || {};
  const planObj = PLANS[plan];
  if (!planObj) return res.status(400).json({ error: 'Paket tidak valid.' });

  db.prepare('UPDATE users SET plan = ?, monthly_quota = ? WHERE id = ?').run(planObj.id, planObj.quota, req.user.id);
  const invId = `INV-${Date.now().toString().slice(-6)}-${req.user.id}`;
  db.prepare(
    'INSERT INTO invoices (id, user_id, plan, amount_cents, status, period) VALUES (?, ?, ?, ?, ?, ?)'
  ).run(invId, req.user.id, planObj.id, Math.round(planObj.priceMonthly * 100), 'paid', currentMonthKey());

  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(freshUser), message: `Paket berhasil diubah ke ${planObj.name}.` });
});

app.post('/api/account/apikey/regenerate', requireAuth, (req, res) => {
  const newKey = generateApiKey();
  db.prepare('UPDATE users SET api_key = ? WHERE id = ?').run(newKey, req.user.id);
  const freshUser = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(freshUser) });
});

app.delete('/api/account', requireAuth, (req, res) => {
  db.prepare('DELETE FROM users WHERE id = ?').run(req.user.id);
  clearSessionCookie(res);
  res.json({ ok: true });
});

// ============================================================================
// PROFILES & DNS CONFIGURATION API
// ============================================================================

function requireOwnProfile(req, res, next) {
  const profile = getProfileById(req.params.profileId);
  if (!profile || profile.userId !== req.user.id) {
    return res.status(404).json({ error: 'Konfigurasi profil tidak ditemukan.' });
  }
  req.profile = profile;
  next();
}

app.get('/api/blocklists', requireAuth, (_req, res) => {
  res.json({ blocklists: getBlocklistSummaries() });
});

app.post('/api/blocklists/:id/sync', requireAuth, async (req, res) => {
  try {
    const result = await syncRemoteBlocklist(req.params.id);
    clearProfileCache(null);
    res.json({ ok: true, result, blocklists: getBlocklistSummaries() });
  } catch (err) {
    res.status(502).json({ error: `Gagal sinkronisasi blocklist: ${err.message}` });
  }
});

app.get('/api/profiles', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT id FROM profiles WHERE user_id = ? ORDER BY created_at ASC').all(req.user.id);
  res.json({ profiles: rows.map((r) => getProfileById(r.id)) });
});

app.post('/api/profiles', requireAuth, (req, res) => {
  const count = db.prepare('SELECT COUNT(*) as c FROM profiles WHERE user_id = ?').get(req.user.id).c;
  const planObj = PLANS[req.user.plan] || PLANS.free;
  if (count >= planObj.maxProfiles) {
    return res.status(403).json({ error: `Batas maksimal ${planObj.maxProfiles} profil untuk paket ${planObj.name}.` });
  }
  const name = String(req.body?.name || 'Konfigurasi Baru').trim().slice(0, 50);
  const profile = createProfileForUser(req.user.id, name || 'Konfigurasi Baru');
  res.status(201).json({ profile });
});

app.get('/api/profiles/:profileId', requireAuth, requireOwnProfile, (req, res) => {
  res.json({ profile: req.profile });
});

app.patch('/api/profiles/:profileId', requireAuth, requireOwnProfile, (req, res) => {
  const { name, security, privacy, parental, settings } = req.body || {};
  const nextName = typeof name === 'string' && name.trim() ? name.trim().slice(0, 50) : req.profile.name;
  const nextSec = security ? { ...req.profile.security, ...security } : req.profile.security;
  const nextPriv = privacy ? { ...req.profile.privacy, ...privacy } : req.profile.privacy;
  const nextPar = parental
    ? {
        ...req.profile.parental,
        ...parental,
        categories: parental.categories
          ? { ...req.profile.parental.categories, ...parental.categories }
          : req.profile.parental.categories,
      }
    : req.profile.parental;
  const nextSet = settings ? { ...req.profile.settings, ...settings } : req.profile.settings;

  db.prepare(
    `UPDATE profiles
     SET name = ?, security_json = ?, privacy_json = ?, parental_json = ?, settings_json = ?
     WHERE id = ?`
  ).run(
    nextName,
    JSON.stringify(nextSec),
    JSON.stringify(nextPriv),
    JSON.stringify(nextPar),
    JSON.stringify(nextSet),
    req.profile.id
  );
  clearProfileCache(req.profile.id);
  res.json({ profile: getProfileById(req.profile.id) });
});

app.delete('/api/profiles/:profileId', requireAuth, requireOwnProfile, (req, res) => {
  const count = db.prepare('SELECT COUNT(*) as c FROM profiles WHERE user_id = ?').get(req.user.id).c;
  if (count <= 1) {
    return res.status(400).json({ error: 'Minimal harus menyisakan 1 profil aktif.' });
  }
  db.prepare('DELETE FROM profiles WHERE id = ?').run(req.profile.id);
  clearProfileCache(req.profile.id);
  res.json({ ok: true });
});

// Allowlist / Denylist rules
app.post('/api/profiles/:profileId/rules', requireAuth, requireOwnProfile, (req, res) => {
  const { listType, domain } = req.body || {};
  if (!['allow', 'deny'].includes(listType)) {
    return res.status(400).json({ error: 'listType harus allow atau deny.' });
  }
  const cleanDomain = String(domain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '')
    .replace(/^\*\./, '');
  if (!cleanDomain || !cleanDomain.includes('.')) {
    return res.status(400).json({ error: 'Masukkan nama domain yang valid (mis. ads.example.com).' });
  }

  db.prepare(
    `INSERT INTO profile_rules (profile_id, list_type, domain, enabled)
     VALUES (?, ?, ?, 1)
     ON CONFLICT(profile_id, list_type, domain) DO UPDATE SET enabled = 1`
  ).run(req.profile.id, listType, cleanDomain);
  clearProfileCache(req.profile.id);
  res.status(201).json({ profile: getProfileById(req.profile.id) });
});

app.patch('/api/profiles/:profileId/rules/:ruleId', requireAuth, requireOwnProfile, (req, res) => {
  const enabled = req.body?.enabled ? 1 : 0;
  db.prepare('UPDATE profile_rules SET enabled = ? WHERE id = ? AND profile_id = ?').run(
    enabled,
    Number(req.params.ruleId),
    req.profile.id
  );
  clearProfileCache(req.profile.id);
  res.json({ profile: getProfileById(req.profile.id) });
});

app.delete('/api/profiles/:profileId/rules/:ruleId', requireAuth, requireOwnProfile, (req, res) => {
  db.prepare('DELETE FROM profile_rules WHERE id = ? AND profile_id = ?').run(
    Number(req.params.ruleId),
    req.profile.id
  );
  clearProfileCache(req.profile.id);
  res.json({ profile: getProfileById(req.profile.id) });
});

// Analytics & Logs
app.get('/api/profiles/:profileId/analytics', requireAuth, requireOwnProfile, (req, res) => {
  const pid = req.profile.id;
  const totals = db
    .prepare(
      `SELECT
        COUNT(*) as total,
        SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) as blocked,
        ROUND(AVG(latency_ms), 1) as avgLatency
       FROM query_logs WHERE profile_id = ?`
    )
    .get(pid);

  const topDomains = db
    .prepare(
      `SELECT domain, COUNT(*) as count
       FROM query_logs WHERE profile_id = ? AND status = 'allowed'
       GROUP BY domain ORDER BY count DESC LIMIT 10`
    )
    .all(pid);

  const topBlocked = db
    .prepare(
      `SELECT domain, reason, COUNT(*) as count
       FROM query_logs WHERE profile_id = ? AND status = 'blocked'
       GROUP BY domain, reason ORDER BY count DESC LIMIT 10`
    )
    .all(pid);

  const topDevices = db
    .prepare(
      `SELECT device_name as name,
              COUNT(*) as count,
              SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) as blocked
       FROM query_logs WHERE profile_id = ?
       GROUP BY device_name ORDER BY count DESC LIMIT 10`
    )
    .all(pid);

  const topReasons = db
    .prepare(
      `SELECT reason, COUNT(*) as count
       FROM query_logs WHERE profile_id = ? AND status = 'blocked' AND reason != ''
       GROUP BY reason ORDER BY count DESC LIMIT 8`
    )
    .all(pid);

  const timeline = db
    .prepare(
      `SELECT strftime('%H:00', created_at) as bucket,
              COUNT(*) as total,
              SUM(CASE WHEN status = 'blocked' THEN 1 ELSE 0 END) as blocked
       FROM query_logs
       WHERE profile_id = ?
       GROUP BY bucket
       ORDER BY bucket ASC
       LIMIT 24`
    )
    .all(pid);

  res.json({
    totals: {
      total: totals?.total || 0,
      blocked: totals?.blocked || 0,
      allowed: (totals?.total || 0) - (totals?.blocked || 0),
      blockRate: totals?.total ? Number(((totals.blocked / totals.total) * 100).toFixed(1)) : 0,
      avgLatency: totals?.avgLatency || 0,
    },
    usage: getUserUsage(req.user.id),
    monthlyQuota: req.user.monthly_quota,
    topDomains,
    topBlocked,
    topDevices,
    topReasons,
    timeline,
  });
});

app.get('/api/profiles/:profileId/logs', requireAuth, requireOwnProfile, (req, res) => {
  const { status = 'all', search = '', device = '', limit = '100' } = req.query;
  const maxRows = Math.min(300, Math.max(10, Number(limit) || 100));
  const conditions = ['profile_id = ?'];
  const params = [req.profile.id];

  if (status === 'blocked' || status === 'allowed') {
    conditions.push('status = ?');
    params.push(status);
  }
  if (typeof search === 'string' && search.trim()) {
    conditions.push('domain LIKE ?');
    params.push(`%${search.trim().toLowerCase()}%`);
  }
  if (typeof device === 'string' && device.trim()) {
    conditions.push('device_name = ?');
    params.push(device.trim());
  }

  params.push(maxRows);
  const logs = db
    .prepare(
      `SELECT id, device_name as deviceName, domain, query_type as queryType, status, reason, client_ip as clientIp, latency_ms as latencyMs, created_at as createdAt
       FROM query_logs
       WHERE ${conditions.join(' AND ')}
       ORDER BY id DESC
       LIMIT ?`
    )
    .all(...params);

  const devices = db
    .prepare('SELECT DISTINCT device_name as name FROM query_logs WHERE profile_id = ? ORDER BY name ASC')
    .all(req.profile.id)
    .map((r) => r.name);

  res.json({ logs, devices });
});

app.delete('/api/profiles/:profileId/logs', requireAuth, requireOwnProfile, (req, res) => {
  db.prepare('DELETE FROM query_logs WHERE profile_id = ?').run(req.profile.id);
  res.json({ ok: true });
});

// Live Interactive DNS Tester (calls the real DoH engine!)
app.post('/api/profiles/:profileId/test', requireAuth, requireOwnProfile, async (req, res) => {
  const { domain, type = 'A', deviceName = 'Dashboard-Tester' } = req.body || {};
  const clean = String(domain || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/\/.*$/, '');
  if (!clean || !clean.includes('.')) {
    return res.status(400).json({ error: 'Masukkan domain valid (mis. ad.doubleclick.net atau google.com).' });
  }
  try {
    const result = await processDnsJsonQuery(clean, type, {
      profileId: req.profile.id,
      deviceName,
      clientIp: getClientIp(req),
    });
    res.json(result);
  } catch (err) {
    res.status(502).json({ error: `DNS resolve gagal: ${err.message}` });
  }
});

// ============================================================================
// LIVE RFC 8484 DoH + DoH JSON ENDPOINTS
// Supports:
//   POST/GET /dns-query/:profileId
//   POST/GET /dns-query/:profileId/:deviceName
//   POST/GET /doh/:profileId
//   POST/GET /doh/:profileId/:deviceName
// ============================================================================

async function handleDohRequest(req, res) {
  const profileId = req.params.profileId;
  const deviceName = decodeURIComponent(req.params.deviceName || 'DoH-Client');
  const clientIp = getClientIp(req);

  try {
    // JSON DoH (Accept: application/dns-json or ?name=...)
    if (req.query.name) {
      const jsonResp = await processDnsJsonQuery(String(req.query.name), String(req.query.type || 'A'), {
        profileId,
        deviceName,
        clientIp,
      });
      res.setHeader('Content-Type', 'application/dns-json');
      return res.json(jsonResp);
    }

    // Binary RFC 8484 DoH (GET ?dns=base64url or POST application/dns-message)
    let wireBuffer = null;
    if (req.method === 'GET' && typeof req.query.dns === 'string') {
      wireBuffer = Buffer.from(req.query.dns, 'base64url');
    } else if (req.method === 'POST' && Buffer.isBuffer(req.body) && req.body.length > 0) {
      wireBuffer = req.body;
    }

    if (!wireBuffer) {
      return res.status(400).json({
        error: 'Berikan query DNS binary (RFC 8484 application/dns-message atau ?dns=...) atau ?name=example.com&type=A.',
      });
    }

    const result = await processDnsWireQuery(wireBuffer, { profileId, deviceName, clientIp });
    res.setHeader('Content-Type', 'application/dns-message');
    res.setHeader('Cache-Control', 'no-cache');
    return res.status(200).send(result.wire);
  } catch (err) {
    return res.status(502).json({ error: `DoH error: ${err.message}` });
  }
}

app.all('/dns-query/:profileId', handleDohRequest);
app.all('/dns-query/:profileId/:deviceName', handleDohRequest);
app.all('/doh/:profileId', handleDohRequest);
app.all('/doh/:profileId/:deviceName', handleDohRequest);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'ShieldDNS', version: '1.0.0', supabase: getSupabaseStatus() });
});

// Serve built React SPA if web/dist exists
const webDist = path.join(__dirname, '..', 'web', 'dist');
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/dns-query/') || req.path.startsWith('/doh/')) {
      return next();
    }
    res.sendFile(path.join(webDist, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`[ShieldDNS] HTTP API + DoH Server listening on http://localhost:${PORT}`);
  startUdpDnsServer();
});
