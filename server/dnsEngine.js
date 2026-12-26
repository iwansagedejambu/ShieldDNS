import dgram from 'node:dgram';
import dnsPacket from 'dns-packet';
import {
  BLOCKLIST_CATALOG,
  PARENTAL_CATEGORIES,
  SECURITY_DOMAINS,
  matchDomainList,
  matchDomainSet,
} from './blocklists.js';
import { db, getProfileById, getUserUsage, recordQueryUsage } from './db.js';

const UPSTREAM_DOH_PRIMARY = 'https://cloudflare-dns.com/dns-query';
const UPSTREAM_DOH_FALLBACK = 'https://dns.quad9.net/dns-query';

// Lightweight in-memory response cache (keyed by profileId + domain + qtype)
const responseCache = new Map();
const MAX_CACHE_ENTRIES = 2000;

export function clearProfileCache(profileId) {
  for (const key of responseCache.keys()) {
    if (!profileId || key.startsWith(`${profileId}:`)) {
      responseCache.delete(key);
    }
  }
}

function isPrivateIp(ip) {
  if (!ip || typeof ip !== 'string') return false;
  return (
    ip.startsWith('10.') ||
    ip.startsWith('127.') ||
    ip.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip) ||
    ip === '::1' ||
    ip.startsWith('fc') ||
    ip.startsWith('fd')
  );
}

export function evaluatePolicy(profile, domain) {
  const clean = String(domain || '').toLowerCase().replace(/\.$/, '');
  if (!clean) return { action: 'allow', reason: '' };

  // 0. Check monthly quota of the profile owner (like NextDNS: passthrough when exceeded)
  const owner = db.prepare('SELECT id, monthly_quota FROM users WHERE id = ?').get(profile.userId);
  if (owner) {
    const usage = getUserUsage(owner.id);
    if (usage.queries >= owner.monthly_quota) {
      return { action: 'allow', reason: 'Quota Exceeded (Passthrough)' };
    }
  }

  // 1. Allowlist (highest priority)
  if (matchDomainList(clean, profile.allowlist || [])) {
    return { action: 'allow', reason: 'Allowlist' };
  }

  // 2. Denylist
  if (matchDomainList(clean, profile.denylist || [])) {
    return { action: 'block', reason: 'Denylist' };
  }

  // 3. Security rules
  const sec = profile.security || {};
  if (
    (sec.threatIntelligence || sec.googleSafeBrowsing || sec.aiThreatDetection) &&
    matchDomainSet(clean, SECURITY_DOMAINS.threatIntelligence)
  ) {
    return { action: 'block', reason: 'Security: Threat Intelligence Feeds' };
  }
  if (sec.cryptojacking && matchDomainSet(clean, SECURITY_DOMAINS.cryptojacking)) {
    return { action: 'block', reason: 'Security: Cryptojacking Protection' };
  }
  if (sec.idnHomograph && clean.split('.').some((label) => label.startsWith('xn--'))) {
    return { action: 'block', reason: 'Security: IDN Homograph Protection' };
  }
  if (sec.typosquatting && matchDomainSet(clean, SECURITY_DOMAINS.typosquattingDomains)) {
    return { action: 'block', reason: 'Security: Typosquatting Protection' };
  }
  if (sec.blockNRD && SECURITY_DOMAINS.suspiciousNrdPatterns.some((rx) => rx.test(clean))) {
    return { action: 'block', reason: 'Security: Newly Registered Domain (NRD)' };
  }
  if (sec.blockParked && matchDomainSet(clean, SECURITY_DOMAINS.parked)) {
    return { action: 'block', reason: 'Security: Parked Domain' };
  }

  // 4. Parental Control categories
  const parentalCats = profile.parental?.categories || {};
  for (const [catKey, enabled] of Object.entries(parentalCats)) {
    if (enabled && PARENTAL_CATEGORIES[catKey] && matchDomainSet(clean, PARENTAL_CATEGORIES[catKey].domains)) {
      return { action: 'block', reason: `Parental: ${PARENTAL_CATEGORIES[catKey].name}` };
    }
  }

  // 5. Privacy Blocklists
  const activeLists = profile.privacy?.blocklists || [];
  for (const listId of activeLists) {
    const catalogItem = BLOCKLIST_CATALOG.find((b) => b.id === listId);
    if (catalogItem && matchDomainSet(clean, catalogItem.domains)) {
      return { action: 'block', reason: `Privacy: ${catalogItem.name}` };
    }
  }

  return { action: 'allow', reason: '' };
}

function buildBlockedPacket(queryPacket, blockMode = 'zero') {
  const question = queryPacket.questions?.[0];
  const isNx = blockMode === 'nxdomain';
  const answers = [];

  if (!isNx && question) {
    if (question.type === 'A') {
      answers.push({
        type: 'A',
        class: 'IN',
        name: question.name,
        ttl: 60,
        data: '0.0.0.0',
      });
    } else if (question.type === 'AAAA') {
      answers.push({
        type: 'AAAA',
        class: 'IN',
        name: question.name,
        ttl: 60,
        data: '::',
      });
    }
  }

  return dnsPacket.encode({
    type: 'response',
    id: queryPacket.id,
    flags: dnsPacket.RECURSION_DESIRED | dnsPacket.RECURSION_AVAILABLE | (isNx ? 3 : 0),
    questions: queryPacket.questions || [],
    answers,
  });
}

async function queryUpstreamWire(wireBuffer, upstreamUrl) {
  const urls = [upstreamUrl || UPSTREAM_DOH_PRIMARY, UPSTREAM_DOH_FALLBACK];
  let lastErr = null;
  for (const url of urls) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/dns-message',
          Accept: 'application/dns-message',
        },
        body: wireBuffer,
        signal: controller.signal,
      });
      if (!resp.ok) throw new Error(`Upstream HTTP ${resp.status}`);
      const ab = await resp.arrayBuffer();
      return Buffer.from(ab);
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw lastErr || new Error('Upstream DNS resolution failed');
}

export async function processDnsWireQuery(wireBuffer, { profileId, deviceName = 'Default', clientIp = '' }) {
  const started = Date.now();
  const queryPacket = dnsPacket.decode(wireBuffer);
  const question = queryPacket.questions?.[0];
  const domain = question?.name || '';
  const queryType = question?.type || 'A';

  const profile = profileId ? getProfileById(profileId) : null;

  // If unknown profile, resolve cleanly as passthrough
  if (!profile) {
    const upstreamBuf = await queryUpstreamWire(wireBuffer, UPSTREAM_DOH_PRIMARY);
    return {
      wire: upstreamBuf,
      decoded: dnsPacket.decode(upstreamBuf),
      status: 'allowed',
      reason: 'No Profile (Passthrough)',
      domain,
      queryType,
      latencyMs: Date.now() - started,
    };
  }

  const decision = evaluatePolicy(profile, domain);
  const blockMode = profile.settings?.blockMode || 'zero';

  if (decision.action === 'block') {
    const blockedWire = buildBlockedPacket(queryPacket, blockMode);
    const latencyMs = Date.now() - started;
    recordQueryUsage(profile.userId, profile.id, {
      deviceName,
      domain,
      queryType,
      status: 'blocked',
      reason: decision.reason,
      clientIp,
      latencyMs,
      logsEnabled: profile.settings?.logsEnabled,
      anonymizeIp: profile.settings?.anonymizeIp,
    });
    return {
      wire: blockedWire,
      decoded: dnsPacket.decode(blockedWire),
      status: 'blocked',
      reason: decision.reason,
      domain,
      queryType,
      latencyMs,
    };
  }

  // Check in-memory cache
  const cacheKey = `${profile.id}:${domain.toLowerCase()}:${queryType}`;
  const cached = responseCache.get(cacheKey);
  let responseWire;

  if (cached && cached.expiresAt > Date.now()) {
    const cloned = Buffer.from(cached.wire);
    // Patch transaction ID to match incoming query
    cloned.writeUInt16BE(queryPacket.id || 0, 0);
    responseWire = cloned;
  } else {
    responseWire = await queryUpstreamWire(wireBuffer, profile.settings?.upstream);
    if (responseCache.size >= MAX_CACHE_ENTRIES) {
      const firstKey = responseCache.keys().next().value;
      if (firstKey) responseCache.delete(firstKey);
    }
    responseCache.set(cacheKey, {
      wire: Buffer.from(responseWire),
      expiresAt: Date.now() + 60_000, // 60s cache
    });
  }

  const decoded = dnsPacket.decode(responseWire);

  // DNS Rebinding Protection check on A/AAAA answers
  if (
    profile.security?.dnsRebinding &&
    !domain.endsWith('.local') &&
    !domain.endsWith('.lan') &&
    decoded.answers?.some((a) => (a.type === 'A' || a.type === 'AAAA') && isPrivateIp(a.data))
  ) {
    const blockedWire = buildBlockedPacket(queryPacket, blockMode);
    const latencyMs = Date.now() - started;
    recordQueryUsage(profile.userId, profile.id, {
      deviceName,
      domain,
      queryType,
      status: 'blocked',
      reason: 'Security: DNS Rebinding Protection',
      clientIp,
      latencyMs,
      logsEnabled: profile.settings?.logsEnabled,
      anonymizeIp: profile.settings?.anonymizeIp,
    });
    return {
      wire: blockedWire,
      decoded: dnsPacket.decode(blockedWire),
      status: 'blocked',
      reason: 'Security: DNS Rebinding Protection',
      domain,
      queryType,
      latencyMs,
    };
  }

  const latencyMs = Date.now() - started;
  recordQueryUsage(profile.userId, profile.id, {
    deviceName,
    domain,
    queryType,
    status: 'allowed',
    reason: decision.reason,
    clientIp,
    latencyMs,
    logsEnabled: profile.settings?.logsEnabled,
    anonymizeIp: profile.settings?.anonymizeIp,
  });

  return {
    wire: responseWire,
    decoded,
    status: 'allowed',
    reason: decision.reason,
    domain,
    queryType,
    latencyMs,
  };
}

export async function processDnsJsonQuery(domain, type = 'A', ctx = {}) {
  const qtype = String(type || 'A').toUpperCase();
  const wire = dnsPacket.encode({
    type: 'query',
    id: Math.floor(Math.random() * 65535),
    flags: dnsPacket.RECURSION_DESIRED,
    questions: [{ type: qtype, name: domain }],
  });

  const result = await processDnsWireQuery(wire, ctx);
  const rcode = (result.decoded.flags || 0) & 0x0f;
  return {
    Status: rcode,
    TC: false,
    RD: true,
    RA: true,
    AD: false,
    CD: false,
    Question: [{ name: domain, type: qtype }],
    Answer: (result.decoded.answers || []).map((a) => ({
      name: a.name,
      type: a.type,
      TTL: a.ttl,
      data: typeof a.data === 'string' ? a.data : JSON.stringify(a.data),
    })),
    ShieldDNS: {
      status: result.status,
      reason: result.reason,
      latencyMs: result.latencyMs,
      profileId: ctx.profileId || null,
      deviceName: ctx.deviceName || 'Default',
    },
  };
}

export function startUdpDnsServer(port = Number(process.env.DNS_UDP_PORT || 5354)) {
  const socket = dgram.createSocket('udp4');

  socket.on('message', async (msg, rinfo) => {
    try {
      // Use configured default profile or first profile in DB for plain UDP 5353 queries
      const defaultProfile =
        process.env.DEFAULT_UDP_PROFILE_ID ||
        db.prepare('SELECT id FROM profiles ORDER BY created_at ASC LIMIT 1').get()?.id;

      const result = await processDnsWireQuery(msg, {
        profileId: defaultProfile,
        deviceName: `UDP-${rinfo.address}`,
        clientIp: rinfo.address,
      });
      socket.send(result.wire, rinfo.port, rinfo.address);
    } catch (err) {
      console.error('[UDP DNS Error]', err.message);
    }
  });

  socket.on('error', (err) => {
    console.warn(`[UDP DNS] Could not bind port ${port}: ${err.message}`);
  });

  socket.bind(port, '0.0.0.0', () => {
    console.log(`[ShieldDNS] UDP DNS Server listening on 0.0.0.0:${port}`);
  });

  return socket;
}
