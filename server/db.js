import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, 'data');
fs.mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, 'shielddns.sqlite'));

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    plan TEXT NOT NULL DEFAULT 'free',
    monthly_quota INTEGER NOT NULL DEFAULT 300000,
    api_key TEXT UNIQUE NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL DEFAULT 'Default',
    security_json TEXT NOT NULL,
    privacy_json TEXT NOT NULL,
    parental_json TEXT NOT NULL,
    settings_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS profile_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    list_type TEXT NOT NULL CHECK(list_type IN ('allow', 'deny')),
    domain TEXT NOT NULL,
    enabled INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(profile_id, list_type, domain)
  );

  CREATE TABLE IF NOT EXISTS query_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL,
    device_name TEXT NOT NULL DEFAULT 'Unknown',
    domain TEXT NOT NULL,
    query_type TEXT NOT NULL DEFAULT 'A',
    status TEXT NOT NULL CHECK(status IN ('allowed', 'blocked')),
    reason TEXT NOT NULL DEFAULT '',
    client_ip TEXT NOT NULL DEFAULT '',
    latency_ms INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_logs_profile_time ON query_logs(profile_id, id DESC);
  CREATE INDEX IF NOT EXISTS idx_logs_user_time ON query_logs(user_id, created_at);

  CREATE TABLE IF NOT EXISTS monthly_usage (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    queries INTEGER NOT NULL DEFAULT 0,
    blocked INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY(user_id, month)
  );

  CREATE TABLE IF NOT EXISTS invoices (
    id TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'paid',
    period TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    priceMonthly: 0,
    quota: 300000,
    maxProfiles: 3,
    description: 'Gratis selamanya hingga 300.000 query/bulan (cocok untuk rumah).',
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    priceMonthly: 1.99,
    quota: 5000000,
    maxProfiles: 20,
    description: 'Hingga 5.000.000 query/bulan, 20 profil, retensi log lebih panjang.',
  },
  business: {
    id: 'business',
    name: 'Business',
    priceMonthly: 19.90,
    quota: 100000000,
    maxProfiles: 100,
    description: 'Unlimited praktis untuk kantor, tim IT, & manajemen banyak router.',
  },
};

export const DEFAULT_SECURITY = {
  threatIntelligence: true,
  aiThreatDetection: true,
  googleSafeBrowsing: true,
  cryptojacking: true,
  dnsRebinding: true,
  idnHomograph: true,
  typosquatting: true,
  dgaProtection: true,
  blockNRD: true,
  blockParked: false,
};

export const DEFAULT_PRIVACY = {
  blocklists: ['shielddns-ads', 'adguard-dns'],
  disguisedTrackers: true,
  allowAffiliate: false,
};

export const DEFAULT_PARENTAL = {
  safeSearch: false,
  categories: {
    adult: false,
    gambling: true,
    social: false,
    gaming: false,
    streaming: false,
  },
};

export const DEFAULT_SETTINGS = {
  logsEnabled: true,
  anonymizeIp: false,
  blockMode: 'zero', // 'zero' (0.0.0.0) | 'nxdomain'
  retentionDays: 30,
  upstream: 'https://cloudflare-dns.com/dns-query',
};

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function generateProfileId() {
  for (let i = 0; i < 10; i++) {
    const id = crypto.randomBytes(3).toString('hex');
    const existing = db.prepare('SELECT id FROM profiles WHERE id = ?').get(id);
    if (!existing) return id;
  }
  return crypto.randomBytes(4).toString('hex');
}

export function generateApiKey() {
  return 'sdns_' + crypto.randomBytes(20).toString('hex');
}

export function currentMonthKey() {
  const now = new Date();
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function createProfileForUser(userId, name = 'Home Router') {
  const id = generateProfileId();
  db.prepare(
    `INSERT INTO profiles (id, user_id, name, security_json, privacy_json, parental_json, settings_json)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    userId,
    name,
    JSON.stringify(DEFAULT_SECURITY),
    JSON.stringify(DEFAULT_PRIVACY),
    JSON.stringify(DEFAULT_PARENTAL),
    JSON.stringify(DEFAULT_SETTINGS)
  );
  return getProfileById(id);
}

export function getProfileById(profileId) {
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(profileId);
  if (!row) return null;
  const rules = db
    .prepare('SELECT id, list_type, domain, enabled, created_at FROM profile_rules WHERE profile_id = ? ORDER BY id DESC')
    .all(profileId);
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    security: JSON.parse(row.security_json),
    privacy: JSON.parse(row.privacy_json),
    parental: JSON.parse(row.parental_json),
    settings: JSON.parse(row.settings_json),
    allowlist: rules.filter((r) => r.list_type === 'allow').map((r) => ({ ...r, enabled: !!r.enabled })),
    denylist: rules.filter((r) => r.list_type === 'deny').map((r) => ({ ...r, enabled: !!r.enabled })),
    createdAt: row.created_at,
  };
}

export function getUserUsage(userId) {
  const month = currentMonthKey();
  const row = db
    .prepare('SELECT queries, blocked FROM monthly_usage WHERE user_id = ? AND month = ?')
    .get(userId, month);
  return {
    month,
    queries: row?.queries || 0,
    blocked: row?.blocked || 0,
  };
}

export function recordQueryUsage(userId, profileId, entry) {
  const month = currentMonthKey();
  const blockedInt = entry.status === 'blocked' ? 1 : 0;
  db.prepare(
    `INSERT INTO monthly_usage (user_id, month, queries, blocked)
     VALUES (?, ?, 1, ?)
     ON CONFLICT(user_id, month) DO UPDATE SET
       queries = queries + 1,
       blocked = blocked + excluded.blocked`
  ).run(userId, month, blockedInt);

  if (entry.logsEnabled !== false) {
    db.prepare(
      `INSERT INTO query_logs (profile_id, user_id, device_name, domain, query_type, status, reason, client_ip, latency_ms)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      profileId,
      userId,
      entry.deviceName || 'Default',
      entry.domain,
      entry.queryType || 'A',
      entry.status,
      entry.reason || '',
      entry.anonymizeIp ? '0.0.0.0' : (entry.clientIp || ''),
      Math.max(0, Math.round(entry.latencyMs || 0))
    );
  }
}

// Seed default demo account if DB is fresh
function seedDemoData() {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@shielddns.io');
  if (existing) return;

  const info = db
    .prepare('INSERT INTO users (email, name, password_hash, plan, monthly_quota, api_key) VALUES (?, ?, ?, ?, ?, ?)')
    .run('demo@shielddns.io', 'Bangbung Admin', hashPassword('demo12345'), 'free', PLANS.free.quota, generateApiKey());

  const userId = Number(info.lastInsertRowid);
  const p1 = createProfileForUser(userId, 'MikroTik hAP lite');
  createProfileForUser(userId, 'HP & Laptop Pribadi');

  db.prepare('INSERT INTO profile_rules (profile_id, list_type, domain, enabled) VALUES (?, ?, ?, 1)').run(
    p1.id,
    'deny',
    'ads.example-tracker.com'
  );
  db.prepare('INSERT INTO profile_rules (profile_id, list_type, domain, enabled) VALUES (?, ?, ?, 1)').run(
    p1.id,
    'allow',
    'mikrotik.com'
  );

  // Seed a few realistic initial logs so Analytics & Logs are immediately vivid
  const sampleQueries = [
    ['MikroTik-hAP', 'google.com', 'A', 'allowed', '', 14],
    ['MikroTik-hAP', 'ad.doubleclick.net', 'A', 'blocked', 'Privacy: ShieldDNS Ads & Trackers', 1],
    ['MikroTik-hAP', 'pagead2.googlesyndication.com', 'A', 'blocked', 'Privacy: ShieldDNS Ads & Trackers', 1],
    ['MikroTik-hAP', 'malware.testcategory.com', 'A', 'blocked', 'Security: Threat Intelligence Feeds', 1],
    ['MikroTik-hAP', 'phishing.testcategory.com', 'A', 'blocked', 'Security: Threat Intelligence Feeds', 1],
    ['Pixel-8', 'www.google-analytics.com', 'A', 'blocked', 'Privacy: AdGuard DNS Filter', 1],
    ['Pixel-8', 'tracking.miui.com', 'A', 'blocked', 'Privacy: ShieldDNS Ads & Trackers', 1],
    ['Laptop-Win11', 'github.com', 'A', 'allowed', '', 18],
    ['Laptop-Win11', 'cloudflare.com', 'A', 'allowed', '', 11],
    ['Laptop-Win11', 'mikrotik.com', 'A', 'allowed', 'Allowlist', 16],
    ['MikroTik-hAP', 'coinhive.com', 'A', 'blocked', 'Security: Cryptojacking Protection', 1],
    ['Pixel-8', 'api.whatsapp.net', 'A', 'allowed', '', 21],
  ];

  for (const [deviceName, domain, queryType, status, reason, latencyMs] of sampleQueries) {
    recordQueryUsage(userId, p1.id, {
      deviceName,
      domain,
      queryType,
      status,
      reason,
      clientIp: '192.168.88.252',
      latencyMs,
      logsEnabled: true,
    });
  }

  db.prepare(
    'INSERT INTO invoices (id, user_id, plan, amount_cents, status, period) VALUES (?, ?, ?, ?, ?, ?)'
  ).run('INV-' + currentMonthKey().replace('-', '') + '-001', userId, 'free', 0, 'paid', currentMonthKey());
}

seedDemoData();
