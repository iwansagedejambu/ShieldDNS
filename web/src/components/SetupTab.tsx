import React, { useState } from 'react';
import {
  Check,
  Copy,
  Laptop,
  Play,
  Router,
  Search,
  ShieldBan,
  ShieldCheck,
  Smartphone,
  Terminal,
} from 'lucide-react';
import { apiFetch } from '../api';
import type { DnsTestResult, Profile } from '../types';

interface SetupTabProps {
  profile: Profile;
  httpPort: number;
  udpPort: number;
  onQueried: () => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export const SetupTab: React.FC<SetupTabProps> = ({
  profile,
  httpPort,
  udpPort,
  onQueried,
  onNotify,
}) => {
  const origin = window.location.origin.includes(':5173')
    ? `http://${window.location.hostname}:${httpPort}`
    : window.location.origin;

  const dohUrl = `${origin}/dns-query/${profile.id}`;
  const dohNamedUrl = `${origin}/dns-query/${profile.id}/MikroTik-hAP`;

  const [copiedField, setCopiedField] = useState('');
  const [guideTab, setGuideTab] = useState<'mikrotik' | 'curl' | 'windows' | 'mobile'>('mikrotik');

  const [testDomain, setTestDomain] = useState('ad.doubleclick.net');
  const [testDevice, setTestDevice] = useState('MikroTik-hAP');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<DnsTestResult | null>(null);

  const copyText = (key: string, label: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(key);
    onNotify(`${label} tersalin`);
    setTimeout(() => setCopiedField(''), 1800);
  };

  const runLiveTest = async (domainOverride?: string) => {
    const target = domainOverride ?? testDomain;
    if (domainOverride) setTestDomain(domainOverride);
    setTesting(true);
    try {
      const res = await apiFetch<DnsTestResult>(`/api/profiles/${profile.id}/test`, {
        method: 'POST',
        body: JSON.stringify({ domain: target, type: 'A', deviceName: testDevice }),
      });
      setTestResult(res);
      onQueried();
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Gagal resolve domain', 'error');
    } finally {
      setTesting(false);
    }
  };

  const mikrotikScript = `/ip dns static add name=dns.domainkamu.com address=IP_VPS_KAMU comment="DoH Bootstrap ShieldDNS"
/ip dns set allow-remote-requests=yes servers="" use-doh-server="https://dns.domainkamu.com/dns-query/${profile.id}/MikroTik-hAP" verify-doh-cert=yes
/ip dns cache flush`;

  const curlScript = `curl "${dohNamedUrl}?name=ad.doubleclick.net&type=A"
curl "${dohNamedUrl}?name=google.com&type=A"
nslookup -port=${udpPort} google.com 127.0.0.1`;

  return (
    <div className="animate-apple-enter space-y-10">
      {/* Clean Typographic Header (no decorative hero box) */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d0d7de] pb-6 dark:border-[#21262d]">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">
            Setup &amp; Connect
          </h1>
          <p className="mt-1 text-[14px] text-[#57606a] dark:text-[#8b949e]">
            Arahkan MikroTik, browser, atau perangkat jaringan ke endpoint DoH profil{' '}
            <span className="font-medium text-[#1f2328] dark:text-[#f0f6fc]">{profile.name}</span>.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-md border border-[#d0d7de] bg-white px-3 py-1.5 font-mono text-[12px] dark:border-[#30363d] dark:bg-[#161b22]">
          <span className="h-2 w-2 rounded-full bg-[#3fb950]" />
          <span className="text-[#1f2328] dark:text-[#e6edf3]">Online</span>
          <span className="text-[#6e7681]">·</span>
          <span className="text-[#58a6ff]">{profile.id}</span>
        </div>
      </div>

      {/* Endpoints Table (Flat hairline rows, zero card soup) */}
      <section className="space-y-3">
        <h2 className="text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Endpoints</h2>
        <div className="surface-panel overflow-hidden rounded-xl">
          <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
            {[
              { key: 'id', label: 'Profile ID', value: profile.id },
              { key: 'doh', label: 'DNS-over-HTTPS (RFC 8484 & JSON)', value: dohUrl },
              { key: 'named', label: 'Named Device DoH', value: dohNamedUrl },
              { key: 'udp', label: 'Local UDP DNS', value: `127.0.0.1:${udpPort}` },
            ].map((row) => (
              <div key={row.key} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <span className="text-[13px] text-[#57606a] dark:text-[#8b949e]">{row.label}</span>
                <div className="flex items-center gap-2">
                  <code className="rounded-md bg-[#f6f8fa] px-2.5 py-1 font-mono text-[12px] text-[#1f2328] dark:bg-[#0d1117] dark:text-[#79c0ff]">
                    {row.value}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(row.key, row.label, row.value)}
                    className="rounded-md border border-[#d0d7de] p-1.5 text-[#57606a] transition hover:bg-[#f6f8fa] hover:text-[#1f2328] dark:border-[#30363d] dark:text-[#8b949e] dark:hover:bg-[#21262d] dark:hover:text-[#f0f6fc]"
                    title="Copy"
                  >
                    {copiedField === row.key ? (
                      <Check className="h-3.5 w-3.5 text-[#3fb950]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live DNS / DoH Query Tester */}
      <section className="space-y-3">
        <div>
          <h2 className="text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Live Resolver Test</h2>
          <p className="mt-0.5 text-[12px] text-[#57606a] dark:text-[#8b949e]">
            Kirim query langsung ke engine DoH lokal untuk memverifikasi aturan blokir dan mencatatnya ke Logs.
          </p>
        </div>

        <div className="surface-panel rounded-xl p-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6e7681]" />
              <input
                type="text"
                value={testDomain}
                onChange={(e) => setTestDomain(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runLiveTest()}
                placeholder="Domain (e.g. ad.doubleclick.net)"
                className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] py-2 pl-9 pr-3 font-mono text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
              />
            </div>
            <input
              type="text"
              value={testDevice}
              onChange={(e) => setTestDevice(e.target.value)}
              placeholder="Device"
              className="w-36 rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
            />
            <button
              type="button"
              disabled={testing}
              onClick={() => runLiveTest()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1f2328] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#32383f] disabled:opacity-50 dark:bg-[#f0f6fc] dark:text-[#0d1117] dark:hover:bg-white"
            >
              <Play className="h-3.5 w-3.5" />
              {testing ? 'Resolving...' : 'Resolve'}
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="mr-1 text-[#6e7681]">Quick test:</span>
            {[
              'google.com',
              'ad.doubleclick.net',
              'malware.testcategory.com',
              'phishing.testcategory.com',
              'coinhive.com',
              'login-bca9988.xyz',
              'tiktok.com',
            ].map((dom) => (
              <button
                key={dom}
                type="button"
                onClick={() => runLiveTest(dom)}
                className="rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-2 py-0.5 font-mono text-[#57606a] transition hover:border-[#58a6ff] hover:text-[#0969da] dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#8b949e] dark:hover:text-[#f0f6fc]"
              >
                {dom}
              </button>
            ))}
          </div>

          {testResult && (
            <div
              className={`mt-4 flex flex-wrap items-start justify-between gap-3 rounded-lg border p-3.5 ${
                testResult.ShieldDNS.status === 'blocked'
                  ? 'border-[#f85149]/35 bg-[#f85149]/10'
                  : 'border-[#3fb950]/35 bg-[#238636]/10'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {testResult.ShieldDNS.status === 'blocked' ? (
                    <ShieldBan className="h-4 w-4 text-[#f85149]" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 text-[#3fb950]" />
                  )}
                  <span className="font-mono text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">
                    {testResult.Question[0]?.name}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                      testResult.ShieldDNS.status === 'blocked'
                        ? 'bg-[#da3633] text-white'
                        : 'bg-[#238636] text-white'
                    }`}
                  >
                    {testResult.ShieldDNS.status}
                  </span>
                </div>
                {testResult.ShieldDNS.reason && (
                  <p className="text-[12px] text-[#57606a] dark:text-[#c9d1d9]">{testResult.ShieldDNS.reason}</p>
                )}
                <p className="font-mono text-[12px] text-[#656d76] dark:text-[#8b949e]">
                  {testResult.Answer.length > 0
                    ? testResult.Answer.map((a) => `${a.data} (${a.type})`).join(' · ')
                    : 'NXDOMAIN'}
                </p>
              </div>
              <span className="font-mono text-[12px] tabular-nums text-[#8b949e]">
                {testResult.ShieldDNS.latencyMs} ms
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Setup Guides */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Client Configuration</h2>
          <div className="inline-flex rounded-lg border border-[#d0d7de] bg-white p-0.5 dark:border-[#30363d] dark:bg-[#161b22]">
            {[
              { id: 'mikrotik', label: 'MikroTik', icon: Router },
              { id: 'curl', label: 'Terminal', icon: Terminal },
              { id: 'windows', label: 'Browser', icon: Laptop },
              { id: 'mobile', label: 'Mobile', icon: Smartphone },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setGuideTab(t.id as typeof guideTab)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-medium transition ${
                    guideTab === t.id
                      ? 'bg-[#eaeef2] text-[#1f2328] dark:bg-[#21262d] dark:text-[#f0f6fc]'
                      : 'text-[#656d76] hover:text-[#1f2328] dark:text-[#8b949e] dark:hover:text-[#e6edf3]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="surface-panel overflow-hidden rounded-xl">
          {guideTab === 'mikrotik' && (
            <div>
              <div className="flex items-center justify-between border-b border-[#d0d7de] px-4 py-2 text-[12px] text-[#57606a] dark:border-[#21262d] dark:text-[#8b949e]">
                <span>RouterOS v6 / v7 (setelah deploy HTTPS di VPS)</span>
                <button
                  type="button"
                  onClick={() => copyText('mt', 'Skrip MikroTik', mikrotikScript)}
                  className="inline-flex items-center gap-1 font-medium text-[#0969da] hover:underline dark:text-[#58a6ff]"
                >
                  {copiedField === 'mt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy
                </button>
              </div>
              <pre className="overflow-x-auto bg-[#0d1117] p-4 font-mono text-[12px] leading-relaxed text-[#e6edf3]">
                {mikrotikScript}
              </pre>
            </div>
          )}

          {guideTab === 'curl' && (
            <div>
              <div className="flex items-center justify-between border-b border-[#d0d7de] px-4 py-2 text-[12px] text-[#57606a] dark:border-[#21262d] dark:text-[#8b949e]">
                <span>Uji langsung dari terminal lokal</span>
                <button
                  type="button"
                  onClick={() => copyText('curl', 'Perintah Terminal', curlScript)}
                  className="inline-flex items-center gap-1 font-medium text-[#0969da] hover:underline dark:text-[#58a6ff]"
                >
                  {copiedField === 'curl' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  Copy
                </button>
              </div>
              <pre className="overflow-x-auto bg-[#0d1117] p-4 font-mono text-[12px] leading-relaxed text-[#e6edf3]">
                {curlScript}
              </pre>
            </div>
          )}

          {guideTab === 'windows' && (
            <div className="space-y-2 p-4 text-[13px] leading-relaxed text-[#57606a] dark:text-[#8b949e]">
              <p>1. Buka pengaturan <strong>Secure DNS</strong> di Chrome, Edge, atau Firefox.</p>
              <p>
                2. Pilih <strong>Custom</strong> dan masukkan{' '}
                <code className="rounded bg-[#0d1117] px-1.5 py-0.5 font-mono text-[#79c0ff]">
                  https://dns.domainkamu.com/dns-query/{profile.id}
                </code>
                .
              </p>
            </div>
          )}

          {guideTab === 'mobile' && (
            <div className="space-y-2 p-4 text-[13px] leading-relaxed text-[#57606a] dark:text-[#8b949e]">
              <p>
                <strong>iOS / macOS:</strong> Gunakan profil <code>.mobileconfig</code> DNS-over-HTTPS yang mengarah ke ID{' '}
                <code className="font-mono text-[#79c0ff]">{profile.id}</code>.
              </p>
              <p>
                <strong>Android:</strong> Gunakan RethinkDNS atau Intra dengan URL{' '}
                <code className="font-mono text-[#79c0ff]">
                  https://dns.domainkamu.com/dns-query/{profile.id}/Android
                </code>
                .
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
