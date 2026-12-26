import React, { useState } from 'react';
import { Plus, RefreshCw, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import type { BlocklistItem, Profile } from '../types';
import { Toggle } from './Toggle';

// ==================== SECURITY TAB (Calm monochrome rows, zero rainbow icon soup) ====================
export const SecurityTab: React.FC<{
  profile: Profile;
  onUpdate: (patch: Partial<Profile>) => Promise<void>;
}> = ({ profile, onUpdate }) => {
  const sec = profile.security;
  const setSec = (key: keyof typeof sec, val: boolean) => {
    onUpdate({ security: { ...sec, [key]: val } });
  };

  const groups: {
    label: string;
    rows: { key: keyof typeof sec; title: string; desc: string; tag?: string }[];
  }[] = [
    {
      label: 'Threat & Phishing Defense',
      rows: [
        {
          key: 'threatIntelligence',
          title: 'Threat Intelligence Feeds',
          desc: 'Blokir domain malware, phishing, C2 botnet, dan ransomware secara real-time.',
        },
        {
          key: 'blockNRD',
          title: 'Block Newly Registered Domains (NRDs)',
          desc: 'Blokir domain berumur < 30 hari yang menjadi sumber utama tautan phishing baru.',
          tag: 'Recommended',
        },
        {
          key: 'aiThreatDetection',
          title: 'Heuristic Threat Detection',
          desc: 'Deteksi pola domain mencurigakan dan infrastruktur serangan baru.',
        },
        {
          key: 'googleSafeBrowsing',
          title: 'Safe Browsing Check',
          desc: 'Perlindungan tambahan dari situs penipuan dan halaman login tiruan.',
        },
      ],
    },
    {
      label: 'Protocol & Domain Hardening',
      rows: [
        {
          key: 'cryptojacking',
          title: 'Cryptojacking Protection',
          desc: 'Cegah skrip penambangan kripto berjalan diam-diam di browser.',
        },
        {
          key: 'dnsRebinding',
          title: 'DNS Rebinding Protection',
          desc: 'Tolak domain publik yang mengembalikan IP lokal (RFC 1918 / 127.0.0.1).',
        },
        {
          key: 'idnHomograph',
          title: 'IDN Homograph Protection',
          desc: 'Blokir domain punycode (xn--) yang menyamar dengan karakter mirip.',
        },
        {
          key: 'typosquatting',
          title: 'Typosquatting Protection',
          desc: 'Blokir domain salah ketik populer (g00gle, paypa1, situs perbankan palsu).',
        },
        {
          key: 'dgaProtection',
          title: 'DGA Malware Protection',
          desc: 'Blokir domain acak yang dihasilkan algoritma malware.',
        },
        {
          key: 'blockParked',
          title: 'Block Parked Domains',
          desc: 'Blokir halaman parkir domain penuh iklan redirect.',
        },
      ],
    },
  ];

  return (
    <div className="animate-apple-enter space-y-8">
      <div className="border-b border-[#d0d7de] pb-5 dark:border-[#21262d]">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">Security</h1>
        <p className="mt-1 text-[14px] text-[#57606a] dark:text-[#8b949e]">
          Semua perubahan langsung aktif di resolver DoH dan UDP tanpa perlu restart router.
        </p>
      </div>

      {groups.map((g) => (
        <section key={g.label} className="space-y-3">
          <h2 className="text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">{g.label}</h2>
          <div className="surface-panel overflow-hidden rounded-xl">
            <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
              {g.rows.map((item) => (
                <div key={item.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">{item.title}</span>
                      {item.tag && (
                        <span className="rounded-md border border-[#3fb950]/35 bg-[#238636]/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#3fb950]">
                          {item.tag}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#57606a] dark:text-[#8b949e]">{item.desc}</p>
                  </div>
                  <Toggle checked={sec[item.key]} onChange={(v) => setSec(item.key, v)} label={item.title} />
                </div>
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
};

// ==================== PRIVACY TAB ====================
export const PrivacyTab: React.FC<{
  profile: Profile;
  blocklists: BlocklistItem[];
  onUpdate: (patch: Partial<Profile>) => Promise<void>;
  onBlocklistsRefresh: (lists: BlocklistItem[]) => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}> = ({ profile, blocklists, onUpdate, onBlocklistsRefresh, onNotify }) => {
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const activeIds = new Set(profile.privacy.blocklists);

  const toggleBlocklist = (id: string) => {
    const next = new Set(activeIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onUpdate({ privacy: { ...profile.privacy, blocklists: Array.from(next) } });
  };

  const handleSync = async (id: string) => {
    setSyncingId(id);
    try {
      const res = await apiFetch<{ result: { added: number; totalDomains: number }; blocklists: BlocklistItem[] }>(
        `/api/blocklists/${id}/sync`,
        { method: 'POST' }
      );
      onBlocklistsRefresh(res.blocklists);
      onNotify(`Sync selesai: +${res.result.added.toLocaleString()} domain baru`);
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Gagal sinkronisasi blocklist', 'error');
    } finally {
      setSyncingId(null);
    }
  };

  return (
    <div className="animate-apple-enter space-y-8">
      <div className="border-b border-[#d0d7de] pb-5 dark:border-[#21262d]">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">Privacy</h1>
        <p className="mt-1 text-[14px] text-[#57606a] dark:text-[#8b949e]">
          Daftar blokir iklan, tracker aplikasi, dan telemetri perangkat.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Blocklists</h2>
        <div className="surface-panel overflow-hidden rounded-xl">
          <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
            {blocklists.map((bl) => {
              const enabled = activeIds.has(bl.id);
              return (
                <div key={bl.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                  <div className="max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">{bl.name}</span>
                      <span className="rounded-md bg-[#f6f8fa] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#57606a] dark:bg-[#0d1117] dark:text-[#8b949e]">
                        {bl.count.toLocaleString()} domains
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#57606a] dark:text-[#8b949e]">{bl.description}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={syncingId === bl.id}
                      onClick={() => handleSync(bl.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d0d7de] px-2.5 py-1 text-[12px] font-medium text-[#57606a] hover:bg-[#f6f8fa] disabled:opacity-50 dark:border-[#30363d] dark:text-[#c9d1d9] dark:hover:bg-[#21262d]"
                    >
                      <RefreshCw className={`h-3 w-3 ${syncingId === bl.id ? 'animate-spin' : ''}`} />
                      {syncingId === bl.id ? 'Syncing' : 'Sync'}
                    </button>
                    <Toggle checked={enabled} onChange={() => toggleBlocklist(bl.id)} label={bl.name} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Tracker Behavior</h2>
        <div className="surface-panel overflow-hidden rounded-xl">
          <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">
                  Block Disguised Third-Party Trackers
                </span>
                <p className="mt-0.5 text-[12px] text-[#57606a] dark:text-[#8b949e]">
                  Blokir tracker pihak ketiga yang menyamar lewat CNAME subdomain pihak pertama.
                </p>
              </div>
              <Toggle
                checked={profile.privacy.disguisedTrackers}
                onChange={(v) => onUpdate({ privacy: { ...profile.privacy, disguisedTrackers: v } })}
              />
            </div>
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">
                  Allow Affiliate &amp; Referral Links
                </span>
                <p className="mt-0.5 text-[12px] text-[#57606a] dark:text-[#8b949e]">
                  Izinkan tautan afiliasi belanja yang sering diblokir oleh blocklist ketat.
                </p>
              </div>
              <Toggle
                checked={profile.privacy.allowAffiliate}
                onChange={(v) => onUpdate({ privacy: { ...profile.privacy, allowAffiliate: v } })}
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// ==================== PARENTAL CONTROL TAB ====================
export const ParentalTab: React.FC<{
  profile: Profile;
  onUpdate: (patch: Partial<Profile>) => Promise<void>;
}> = ({ profile, onUpdate }) => {
  const cats = profile.parental.categories;
  const setCat = (key: keyof typeof cats, val: boolean) => {
    onUpdate({ parental: { ...profile.parental, categories: { ...cats, [key]: val } } });
  };

  const list: { key: keyof typeof cats; title: string; examples: string }[] = [
    { key: 'gambling', title: 'Gambling & Online Betting', examples: 'bet365, 1xbet, stake, situs judi' },
    { key: 'adult', title: 'Adult Content (18+)', examples: 'Konten dewasa & eksplisit' },
    { key: 'social', title: 'Social Networks', examples: 'TikTok, Facebook, Instagram, X, Reddit' },
    { key: 'gaming', title: 'Online Gaming', examples: 'Roblox, Steam, Epic Games, Mobile Legends' },
    { key: 'streaming', title: 'Video Streaming', examples: 'YouTube, Netflix, Twitch, Disney+' },
  ];

  return (
    <div className="animate-apple-enter space-y-8">
      <div className="border-b border-[#d0d7de] pb-5 dark:border-[#21262d]">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">
          Parental Control
        </h1>
        <p className="mt-1 text-[14px] text-[#57606a] dark:text-[#8b949e]">
          Batasi kategori situs dan aplikasi tertentu untuk jaringan keluarga atau kantor.
        </p>
      </div>

      <div className="surface-panel overflow-hidden rounded-xl">
        <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
          {list.map((c) => (
            <div key={c.key} className="flex items-center justify-between gap-4 px-5 py-3.5">
              <div>
                <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">{c.title}</span>
                <p className="mt-0.5 text-[12px] text-[#57606a] dark:text-[#8b949e]">{c.examples}</p>
              </div>
              <Toggle checked={cats[c.key]} onChange={(v) => setCat(c.key, v)} label={c.title} />
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">Enforce SafeSearch</span>
              <p className="mt-0.5 text-[12px] text-[#57606a] dark:text-[#8b949e]">
                Saring hasil pencarian eksplisit di mesin pencari utama.
              </p>
            </div>
            <Toggle
              checked={profile.parental.safeSearch}
              onChange={(v) => onUpdate({ parental: { ...profile.parental, safeSearch: v } })}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

// ==================== DENYLIST & ALLOWLIST TAB ====================
export const RulesListTab: React.FC<{
  profile: Profile;
  listType: 'deny' | 'allow';
  onProfileChange: (profile: Profile) => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}> = ({ profile, listType, onProfileChange, onNotify }) => {
  const [domain, setDomain] = useState('');
  const rules = listType === 'deny' ? profile.denylist : profile.allowlist;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ profile: Profile }>(`/api/profiles/${profile.id}/rules`, {
        method: 'POST',
        body: JSON.stringify({ listType, domain }),
      });
      onProfileChange(res.profile);
      onNotify(`${domain.trim()} ditambahkan ke ${listType === 'deny' ? 'Denylist' : 'Allowlist'}`);
      setDomain('');
    } catch (e2: unknown) {
      onNotify(e2 instanceof Error ? e2.message : 'Domain tidak valid', 'error');
    }
  };

  const handleToggle = async (ruleId: number, enabled: boolean) => {
    const res = await apiFetch<{ profile: Profile }>(`/api/profiles/${profile.id}/rules/${ruleId}`, {
      method: 'PATCH',
      body: JSON.stringify({ enabled }),
    });
    onProfileChange(res.profile);
  };

  const handleDelete = async (ruleId: number) => {
    const res = await apiFetch<{ profile: Profile }>(`/api/profiles/${profile.id}/rules/${ruleId}`, {
      method: 'DELETE',
    });
    onProfileChange(res.profile);
    onNotify('Aturan dihapus', 'info');
  };

  return (
    <div className="animate-apple-enter space-y-6">
      <div className="border-b border-[#d0d7de] pb-5 dark:border-[#21262d]">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">
          {listType === 'deny' ? 'Denylist' : 'Allowlist'}
        </h1>
        <p className="mt-1 text-[14px] text-[#57606a] dark:text-[#8b949e]">
          {listType === 'deny'
            ? 'Blokir paksa domain tertentu beserta seluruh subdomain-nya.'
            : 'Prioritas tertinggi — kecualikan domain dari seluruh blocklist.'}
        </p>
      </div>

      <form onSubmit={handleAdd} className="flex gap-2">
        <input
          type="text"
          value={domain}
          onChange={(e) => setDomain(e.target.value)}
          placeholder="Add domain (e.g. ads.example.com)"
          className="flex-1 rounded-lg border border-[#d0d7de] bg-white px-3.5 py-2 font-mono text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#161b22] dark:text-[#f0f6fc]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f2328] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#32383f] dark:bg-[#f0f6fc] dark:text-[#0d1117] dark:hover:bg-white"
        >
          <Plus className="h-4 w-4" />
          Add
        </button>
      </form>

      <div className="surface-panel overflow-hidden rounded-xl">
        {rules.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-[#6e7681]">
            Belum ada domain pada {listType === 'deny' ? 'Denylist' : 'Allowlist'}.
          </p>
        ) : (
          <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
            {rules.map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`h-2 w-2 rounded-full ${listType === 'deny' ? 'bg-[#f85149]' : 'bg-[#3fb950]'}`}
                  />
                  <span
                    className={`font-mono text-[13px] ${
                      r.enabled ? 'text-[#1f2328] dark:text-[#f0f6fc]' : 'text-[#6e7681] line-through'
                    }`}
                  >
                    *.{r.domain}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <Toggle checked={r.enabled} onChange={(v) => handleToggle(r.id, v)} />
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="rounded-md p-1.5 text-[#6e7681] transition hover:bg-[#f85149]/10 hover:text-[#f85149]"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ==================== SETTINGS TAB ====================
export const SettingsTab: React.FC<{
  profile: Profile;
  canDelete: boolean;
  onUpdate: (patch: Partial<Profile>) => Promise<void>;
  onDelete: () => Promise<void>;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}> = ({ profile, canDelete, onUpdate, onDelete, onNotify }) => {
  const [name, setName] = useState(profile.name);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdate({ name });
    onNotify('Nama konfigurasi disimpan');
  };

  return (
    <div className="animate-apple-enter space-y-8">
      <div className="border-b border-[#d0d7de] pb-5 dark:border-[#21262d]">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">Settings</h1>
        <p className="mt-1 text-[14px] text-[#57606a] dark:text-[#8b949e]">
          Preferensi logging, mode blokir, dan konfigurasi profil <span className="font-mono">{profile.id}</span>.
        </p>
      </div>

      <div className="surface-panel overflow-hidden rounded-xl">
        <form onSubmit={handleSaveName} className="flex flex-wrap items-end justify-between gap-3 px-5 py-4">
          <div className="min-w-[220px] flex-1">
            <label className="mb-1 block text-[12px] text-[#57606a] dark:text-[#8b949e]">Configuration Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full max-w-sm rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#1f2328] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#32383f] dark:bg-[#f0f6fc] dark:text-[#0d1117]"
          >
            Save
          </button>
        </form>

        <div className="divide-y divide-[#d0d7de] border-t border-[#d0d7de] dark:divide-[#21262d] dark:border-[#21262d]">
          <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">Block Response Mode</span>
              <p className="text-[12px] text-[#57606a] dark:text-[#8b949e]">Respon DNS saat domain diblokir.</p>
            </div>
            <select
              value={profile.settings.blockMode}
              onChange={(e) =>
                onUpdate({ settings: { ...profile.settings, blockMode: e.target.value as 'zero' | 'nxdomain' } })
              }
              className="rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 text-[12px] font-medium text-[#1f2328] dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
            >
              <option value="zero">0.0.0.0 / :: (Recommended)</option>
              <option value="nxdomain">NXDOMAIN</option>
            </select>
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">Enable Query Logs</span>
              <p className="text-[12px] text-[#57606a] dark:text-[#8b949e]">Simpan riwayat query ke Analytics &amp; Logs.</p>
            </div>
            <Toggle
              checked={profile.settings.logsEnabled}
              onChange={(v) => onUpdate({ settings: { ...profile.settings, logsEnabled: v } })}
            />
          </div>

          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <span className="text-[14px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">Anonymize Client IP</span>
              <p className="text-[12px] text-[#57606a] dark:text-[#8b949e]">Sembunyikan alamat IP klien pada log.</p>
            </div>
            <Toggle
              checked={profile.settings.anonymizeIp}
              onChange={(v) => onUpdate({ settings: { ...profile.settings, anonymizeIp: v } })}
            />
          </div>
        </div>
      </div>

      {canDelete && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#f85149]/35 bg-[#f85149]/[0.05] p-5">
          <div>
            <h3 className="text-[14px] font-semibold text-[#f85149]">Delete Configuration</h3>
            <p className="text-[12px] text-[#57606a] dark:text-[#8b949e]">
              Hapus profil {profile.id} beserta seluruh aturan &amp; log secara permanen.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              if (confirm(`Hapus profil "${profile.name}" (${profile.id})?`)) onDelete();
            }}
            className="rounded-lg border border-[#f85149]/50 px-3.5 py-1.5 text-[12px] font-semibold text-[#f85149] transition hover:bg-[#da3633] hover:text-white"
          >
            Delete Profile
          </button>
        </section>
      )}
    </div>
  );
};
