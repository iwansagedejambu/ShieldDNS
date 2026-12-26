// Built-in curated domain sets + optional remote blocklist sync (lightweight in-memory Set)

export const BLOCKLIST_CATALOG = [
  {
    id: 'shielddns-ads',
    name: 'ShieldDNS Ads & Trackers',
    description: 'Filter bawaan cepat untuk iklan web, banner HP, analitik, dan telemetry.',
    category: 'Ads & Trackers',
    sourceUrl: 'https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts',
    domains: new Set([
      'doubleclick.net',
      'ad.doubleclick.net',
      'googleads.g.doubleclick.net',
      'pagead2.googlesyndication.com',
      'googlesyndication.com',
      'adservice.google.com',
      'ads.youtube.com',
      'google-analytics.com',
      'www.google-analytics.com',
      'ssl.google-analytics.com',
      'googletagmanager.com',
      'taboola.com',
      'outbrain.com',
      'criteo.com',
      'criteo.net',
      'pubmatic.com',
      'rubiconproject.com',
      'openx.net',
      'adnxs.com',
      'adsrvr.org',
      'scorecardresearch.com',
      'quantserve.com',
      'tracking.miui.com',
      'data.mistat.xiaomi.com',
      'metrics.icloud.com',
      'app-measurement.com',
      'graph.instagram.com',
      'an.facebook.com',
      'pixel.facebook.com',
      'ads.tiktok.com',
      'analytics.tiktok.com',
      'log-va.tiktokv.com',
      'ad.xiaomi.com',
      'ads.mopub.com',
      'unityads.unity3d.com',
      'applovin.com',
      'vungle.com',
      'chartboost.com',
      'inmobi.com',
      'moatads.com',
      'hotjar.com',
      'mixpanel.com',
      'amplitude.com',
      'segment.io',
      'branch.io',
      'adjust.com',
      'appsflyer.com',
      'kochava.com',
      'bugsnag.com',
    ]),
  },
  {
    id: 'adguard-dns',
    name: 'AdGuard DNS Filter',
    description: 'Kombinasi daftar blokir AdGuard untuk iklan, pop-up, dan tracker lintas platform.',
    category: 'Ads & Trackers',
    sourceUrl: 'https://adguardteam.github.io/AdGuardSDNSFilter/Filters/filter.txt',
    domains: new Set([
      'ad.doubleclick.net',
      'pagead2.googlesyndication.com',
      'google-analytics.com',
      'www.google-analytics.com',
      'ads.yahoo.com',
      'advertising.com',
      'amazon-adsystem.com',
      'adroll.com',
      'smartadserver.com',
      'popads.net',
      'popcash.net',
      'propellerads.com',
      'exoclick.com',
      'mgid.com',
      'revcontent.com',
      'zedo.com',
      'media.net',
      'adform.net',
      'serving-sys.com',
      'yieldmo.com',
      'sharethrough.com',
      'teads.tv',
      'tracking.miui.com',
    ]),
  },
  {
    id: 'hagezi-normal',
    name: 'HaGeZi - Multi NORMAL',
    description: 'Daftar seimbang modern untuk memblokir iklan, tracker, metrik, dan domain buruk tanpa merusak situs.',
    category: 'Balanced Privacy',
    sourceUrl: 'https://raw.githubusercontent.com/hagezi/dns-blocklists/main/domains/light.txt',
    domains: new Set([
      'doubleclick.net',
      'googlesyndication.com',
      'google-analytics.com',
      'facebook.net',
      'connect.facebook.net',
      'ads-twitter.com',
      'analytics.twitter.com',
      'bat.bing.com',
      'clarity.ms',
      'telemetry.microsoft.com',
      'vortex.data.microsoft.com',
      'events.data.microsoft.com',
      'browser.pipe.aria.microsoft.com',
      'tracking.miui.com',
      'samsungcloudsolution.com',
      'smetrics.samsung.com',
      'metrics.data.hicloud.com',
    ]),
  },
  {
    id: 'oisd',
    name: 'OISD Big',
    description: 'Fokus nol false-positive: menyaring iklan, tracker, dan domain berbahaya dengan aman.',
    category: 'Zero False-Positive',
    sourceUrl: 'https://small.oisd.nl/domainswild2',
    domains: new Set([
      'ad.doubleclick.net',
      'pagead2.googlesyndication.com',
      'adservice.google.com',
      'popads.net',
      'propellerads.com',
      'taboola.com',
      'outbrain.com',
      'mgid.com',
      'criteo.com',
      'adnxs.com',
      'scorecardresearch.com',
    ]),
  },
];

export const SECURITY_DOMAINS = {
  threatIntelligence: new Set([
    'malware.testcategory.com',
    'phishing.testcategory.com',
    'malware.wicar.org',
    'eicar.test',
    'badssl-phish.test',
    'fake-bank-login.test',
    'evil-payload.test',
    'ransomware-c2.test',
    'botnet-dropper.test',
    'phish-verify-account.test',
  ]),
  cryptojacking: new Set([
    'coinhive.com',
    'coin-hive.com',
    'authedmine.com',
    'cryptoloot.pro',
    'crypto-loot.com',
    'minexmr.com',
    'webminepool.com',
    'jsecoin.com',
    'miner.pr0gramm.com',
    'ppoi.org',
    'monerominer.rocks',
  ]),
  parked: new Set([
    'sedoparking.com',
    'parkingcrew.net',
    'bodis.com',
    'above.com',
    'hugedomains.com',
  ]),
  suspiciousNrdPatterns: [
    /^(login|verify|secure|update|wallet|bank|bca|bri|mandiri|dana|ovo|gopay)-[a-z0-9]{4,}\.(xyz|top|click|tk|ml|ga|cf|gq|buzz|monster|icu)$/i,
    /\.nrd-test\.shielddns\.local$/i,
    /^new-phish-.*\.test$/i,
  ],
  typosquattingDomains: new Set([
    'g00gle.com',
    'gooogle.com',
    'faceb00k.com',
    'paypa1.com',
    'micros0ft.com',
    'instagrarn.com',
    'klikbca-login.com',
    'brimo-verifikasi.com',
  ]),
};

export const PARENTAL_CATEGORIES = {
  adult: {
    name: 'Adult Content',
    domains: new Set(['pornhub.com', 'xvideos.com', 'xnxx.com', 'xhamster.com', 'onlyfans.com', 'redtube.com']),
  },
  gambling: {
    name: 'Gambling & Online Betting',
    domains: new Set([
      'bet365.com',
      '1xbet.com',
      'slot88.test',
      'judionline.test',
      'pokerstars.com',
      'draftkings.com',
      'stake.com',
      'pragmaticplay.net',
    ]),
  },
  social: {
    name: 'Social Networks',
    domains: new Set([
      'tiktok.com',
      'facebook.com',
      'instagram.com',
      'twitter.com',
      'x.com',
      'snapchat.com',
      'reddit.com',
      'threads.net',
    ]),
  },
  gaming: {
    name: 'Online Gaming',
    domains: new Set([
      'steampowered.com',
      'steamcommunity.com',
      'roblox.com',
      'epicgames.com',
      'riotgames.com',
      'leagueoflegends.com',
      'mobilelegends.com',
      'garena.com',
    ]),
  },
  streaming: {
    name: 'Video Streaming',
    domains: new Set(['youtube.com', 'youtu.be', 'netflix.com', 'twitch.tv', 'disneyplus.com', 'vidio.com']),
  },
};

export function matchDomainSet(domain, domainSet) {
  const clean = domain.toLowerCase().replace(/\.$/, '');
  if (domainSet.has(clean)) return true;
  const parts = clean.split('.');
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join('.');
    if (domainSet.has(parent)) return true;
  }
  return false;
}

export function matchDomainList(domain, rules) {
  const clean = domain.toLowerCase().replace(/\.$/, '');
  for (const rule of rules) {
    if (!rule.enabled) continue;
    const target = rule.domain.toLowerCase().replace(/^\*\./, '').replace(/\.$/, '');
    if (clean === target || clean.endsWith('.' + target)) {
      return rule;
    }
  }
  return null;
}

export async function syncRemoteBlocklist(blocklistId) {
  const item = BLOCKLIST_CATALOG.find((b) => b.id === blocklistId);
  if (!item || !item.sourceUrl) {
    throw new Error('Blocklist tidak ditemukan.');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const resp = await fetch(item.sourceUrl, { signal: controller.signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const text = await resp.text();
    const lines = text.split(/\r?\n/);
    let added = 0;
    const MAX_ADD = 15000; // keep memory crisp for local SaaS demo

    for (const raw of lines) {
      if (added >= MAX_ADD) break;
      const line = raw.trim();
      if (!line || line.startsWith('#') || line.startsWith('!')) continue;
      let dom = '';
      if (line.startsWith('||') && line.includes('^')) {
        dom = line.slice(2, line.indexOf('^')).trim();
      } else if (line.startsWith('0.0.0.0 ') || line.startsWith('127.0.0.1 ')) {
        dom = line.split(/\s+/)[1]?.trim() || '';
      } else if (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(line)) {
        dom = line;
      }
      if (dom && dom !== 'localhost' && dom.includes('.') && !dom.includes('/')) {
        if (!item.domains.has(dom.toLowerCase())) {
          item.domains.add(dom.toLowerCase());
          added++;
        }
      }
    }
    item.lastSyncedAt = new Date().toISOString();
    return { id: item.id, totalDomains: item.domains.size, added, lastSyncedAt: item.lastSyncedAt };
  } finally {
    clearTimeout(timer);
  }
}

export function getBlocklistSummaries() {
  return BLOCKLIST_CATALOG.map((b) => ({
    id: b.id,
    name: b.name,
    description: b.description,
    category: b.category,
    count: b.domains.size,
    lastSyncedAt: b.lastSyncedAt || null,
  }));
}
