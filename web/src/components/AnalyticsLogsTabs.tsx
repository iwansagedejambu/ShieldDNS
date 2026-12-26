import React, { useEffect, useState } from 'react';
import { RefreshCw, Search, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import type { AnalyticsData, Profile, QueryLog } from '../types';

export const AnalyticsTab: React.FC<{ profileId: string; refreshKey: number }> = ({
  profileId,
  refreshKey,
}) => {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await apiFetch<AnalyticsData>(`/api/profiles/${profileId}/analytics`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [profileId, refreshKey]);

  if (loading && !data) {
    return <div className="py-16 text-center font-mono text-[13px] text-[#6e7681]">Loading analytics...</div>;
  }
  if (!data) return null;

  const maxBucket = Math.max(1, ...data.timeline.map((t) => t.total));
  const maxBlocked = Math.max(1, ...data.topBlocked.map((b) => b.count));
  const maxAllowed = Math.max(1, ...data.topDomains.map((d) => d.count));

  return (
    <div className="animate-apple-enter space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#d0d7de] pb-5 dark:border-[#21262d]">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">
            Analytics
          </h1>
          <p className="mt-1 text-[14px] text-[#57606a] dark:text-[#8b949e]">
            Ringkasan query DNS, rasio pemblokiran, dan performa resolver.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#d0d7de] px-3 py-1.5 text-[12px] font-medium text-[#57606a] hover:bg-white dark:border-[#30363d] dark:text-[#c9d1d9] dark:hover:bg-[#161b22]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Unified Horizontal Stat Strip (replaces 4 repetitive boxes) */}
      <div className="surface-panel grid grid-cols-2 divide-y divide-[#d0d7de] overflow-hidden rounded-xl sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-[#21262d]">
        <div className="p-4">
          <p className="text-[12px] text-[#57606a] dark:text-[#8b949e]">Total Queries</p>
          <p className="mt-1 font-mono text-[24px] font-semibold tabular-nums text-[#1f2328] dark:text-[#f0f6fc]">
            {data.totals.total.toLocaleString()}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[12px] text-[#57606a] dark:text-[#8b949e]">Blocked</p>
          <p className="mt-1 font-mono text-[24px] font-semibold tabular-nums text-[#f85149]">
            {data.totals.blocked.toLocaleString()}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[12px] text-[#57606a] dark:text-[#8b949e]">Block Rate</p>
          <p className="mt-1 font-mono text-[24px] font-semibold tabular-nums text-[#1f2328] dark:text-[#f0f6fc]">
            {data.totals.blockRate}%
          </p>
        </div>
        <div className="p-4">
          <p className="text-[12px] text-[#57606a] dark:text-[#8b949e]">Avg Latency</p>
          <p className="mt-1 font-mono text-[24px] font-semibold tabular-nums text-[#1f2328] dark:text-[#f0f6fc]">
            {data.totals.avgLatency}
            <span className="ml-1 text-[12px] font-normal text-[#8b949e]">ms</span>
          </p>
        </div>
      </div>

      {/* Hourly Activity Chart */}
      <section className="surface-panel rounded-xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Hourly Query Volume</h2>
          <div className="flex items-center gap-4 text-[12px] text-[#57606a] dark:text-[#8b949e]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#58a6ff]" /> Total
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#f85149]" /> Blocked
            </span>
          </div>
        </div>

        {data.timeline.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-[#6e7681]">Belum ada data query.</p>
        ) : (
          <div className="flex h-40 items-end gap-3 pt-4">
            {data.timeline.map((item) => {
              const totalH = Math.max(8, Math.round((item.total / maxBucket) * 124));
              const blockedH = item.blocked > 0 ? Math.max(4, Math.round((item.blocked / maxBucket) * 124)) : 0;
              return (
                <div key={item.bucket} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex w-full max-w-[32px] items-end justify-center gap-1">
                    <div
                      title={`Total: ${item.total}`}
                      className="w-3 rounded-t bg-[#58a6ff]/85"
                      style={{ height: `${totalH}px` }}
                    />
                    <div
                      title={`Blocked: ${item.blocked}`}
                      className="w-3 rounded-t bg-[#f85149]/85"
                      style={{ height: `${blockedH}px` }}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-[#6e7681]">{item.bucket}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Breakdown Tables */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="surface-panel rounded-xl p-5">
          <h3 className="mb-4 text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Top Blocked Domains</h3>
          <div className="space-y-3">
            {data.topBlocked.length === 0 ? (
              <p className="text-[12px] text-[#6e7681]">Belum ada domain terblokir.</p>
            ) : (
              data.topBlocked.map((b, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="truncate font-mono text-[#1f2328] dark:text-[#e6edf3]">{b.domain}</span>
                    <span className="shrink-0 font-mono tabular-nums text-[#f85149]">{b.count}</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#eaeef2] dark:bg-[#0d1117]">
                    <div
                      className="h-full bg-[#f85149]/80"
                      style={{ width: `${Math.max(8, (b.count / maxBlocked) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="surface-panel rounded-xl p-5">
          <h3 className="mb-4 text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Top Resolved Domains</h3>
          <div className="space-y-3">
            {data.topDomains.length === 0 ? (
              <p className="text-[12px] text-[#6e7681]">Belum ada query diizinkan.</p>
            ) : (
              data.topDomains.map((d, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="truncate font-mono text-[#1f2328] dark:text-[#e6edf3]">{d.domain}</span>
                    <span className="shrink-0 font-mono tabular-nums text-[#58a6ff]">{d.count}</span>
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#eaeef2] dark:bg-[#0d1117]">
                    <div
                      className="h-full bg-[#58a6ff]/80"
                      style={{ width: `${Math.max(8, (d.count / maxAllowed) * 100)}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="surface-panel rounded-xl p-5">
          <h3 className="mb-3 text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Active Devices</h3>
          <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
            {data.topDevices.map((dev, i) => (
              <div key={i} className="flex items-center justify-between py-2 text-[13px] first:pt-0 last:pb-0">
                <span className="text-[#1f2328] dark:text-[#e6edf3]">{dev.name}</span>
                <span className="font-mono text-[12px] tabular-nums text-[#8b949e]">
                  {dev.count} · <span className="text-[#f85149]">{dev.blocked} blocked</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="surface-panel rounded-xl p-5">
          <h3 className="mb-3 text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Block Reasons</h3>
          <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
            {data.topReasons.length === 0 ? (
              <p className="text-[12px] text-[#6e7681]">Belum ada pemblokiran.</p>
            ) : (
              data.topReasons.map((r, i) => (
                <div key={i} className="flex items-center justify-between gap-2 py-2 text-[12px] first:pt-0 last:pb-0">
                  <span className="truncate text-[#57606a] dark:text-[#c9d1d9]">{r.reason}</span>
                  <span className="font-mono tabular-nums text-[#1f2328] dark:text-[#f0f6fc]">{r.count}</span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export const LogsTab: React.FC<{
  profile: Profile;
  refreshKey: number;
  onProfileChange: (p: Profile) => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}> = ({ profile, refreshKey, onProfileChange, onNotify }) => {
  const [logs, setLogs] = useState<QueryLog[]>([]);
  const [devices, setDevices] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'blocked' | 'allowed'>('all');
  const [deviceFilter, setDeviceFilter] = useState('');
  const [search, setSearch] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchLogs = async () => {
    const q = new URLSearchParams({ status: statusFilter, search, device: deviceFilter, limit: '100' });
    const res = await apiFetch<{ logs: QueryLog[]; devices: string[] }>(
      `/api/profiles/${profile.id}/logs?${q.toString()}`
    );
    setLogs(res.logs);
    setDevices(res.devices);
  };

  useEffect(() => {
    fetchLogs();
  }, [profile.id, statusFilter, deviceFilter, search, refreshKey]);

  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(fetchLogs, 4000);
    return () => clearInterval(id);
  }, [autoRefresh, profile.id, statusFilter, deviceFilter, search]);

  const quickRule = async (domain: string, listType: 'allow' | 'deny') => {
    const res = await apiFetch<{ profile: Profile }>(`/api/profiles/${profile.id}/rules`, {
      method: 'POST',
      body: JSON.stringify({ listType, domain }),
    });
    onProfileChange(res.profile);
    onNotify(`${domain} masuk ke ${listType === 'allow' ? 'Allowlist' : 'Denylist'}`);
  };

  const handleClear = async () => {
    if (!confirm('Hapus semua log untuk profil ini?')) return;
    await apiFetch(`/api/profiles/${profile.id}/logs`, { method: 'DELETE' });
    fetchLogs();
    onNotify('Log dibersihkan', 'info');
  };

  return (
    <div className="animate-apple-enter space-y-5">
      <div className="border-b border-[#d0d7de] pb-5 dark:border-[#21262d]">
        <h1 className="text-[26px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">Live Logs</h1>
        <p className="mt-1 text-[14px] text-[#57606a] dark:text-[#8b949e]">
          Inspeksi query DNS masuk dan kelola Allowlist/Denylist dalam satu klik.
        </p>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6e7681]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search domain..."
              className="w-full rounded-lg border border-[#d0d7de] bg-white py-1.5 pl-9 pr-3 font-mono text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#161b22] dark:text-[#f0f6fc]"
            />
          </div>

          <div className="inline-flex rounded-lg border border-[#d0d7de] bg-white p-0.5 text-[12px] dark:border-[#30363d] dark:bg-[#161b22]">
            {(['all', 'blocked', 'allowed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  statusFilter === s
                    ? 'bg-[#eaeef2] text-[#1f2328] dark:bg-[#21262d] dark:text-[#f0f6fc]'
                    : 'text-[#656d76] dark:text-[#8b949e]'
                }`}
              >
                {s === 'all' ? 'All' : s === 'blocked' ? 'Blocked' : 'Allowed'}
              </button>
            ))}
          </div>

          <select
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className="rounded-lg border border-[#d0d7de] bg-white px-3 py-1.5 text-[12px] text-[#1f2328] focus:outline-none dark:border-[#30363d] dark:bg-[#161b22] dark:text-[#f0f6fc]"
          >
            <option value="">All Devices</option>
            {devices.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-medium ${
              autoRefresh
                ? 'border-[#3fb950]/40 bg-[#238636]/12 text-[#3fb950]'
                : 'border-[#d0d7de] text-[#6e7681] dark:border-[#30363d]'
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${autoRefresh ? 'bg-[#3fb950]' : 'bg-[#6e7681]'}`} />
            Live
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="rounded-lg border border-[#d0d7de] p-1.5 text-[#57606a] hover:border-[#f85149]/50 hover:text-[#f85149] dark:border-[#30363d] dark:text-[#8b949e]"
            title="Clear Logs"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Log Stream */}
      <div className="surface-panel overflow-hidden rounded-xl">
        {logs.length === 0 ? (
          <p className="py-12 text-center text-[13px] text-[#6e7681]">Tidak ada log yang cocok.</p>
        ) : (
          <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
            {logs.map((row) => (
              <div
                key={row.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-[#f6f8fa] dark:hover:bg-[#21262d]/45"
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                      row.status === 'blocked' ? 'bg-[#f85149]' : 'bg-[#3fb950]'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-mono text-[13px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">
                        {row.domain}
                      </span>
                      <span className="rounded bg-[#f6f8fa] px-1.5 py-0.5 font-mono text-[10px] text-[#656d76] dark:bg-[#0d1117] dark:text-[#8b949e]">
                        {row.queryType}
                      </span>
                      {row.reason && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${
                            row.status === 'blocked'
                              ? 'bg-[#f85149]/12 text-[#f85149]'
                              : 'bg-[#238636]/15 text-[#3fb950]'
                          }`}
                        >
                          {row.reason}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[#6e7681]">
                      {row.deviceName} · {row.latencyMs}ms · {row.createdAt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => quickRule(row.domain, 'allow')}
                    className="rounded-md border border-[#d0d7de] px-2 py-0.5 text-[11px] font-medium text-[#57606a] hover:border-[#3fb950] hover:text-[#3fb950] dark:border-[#30363d] dark:text-[#8b949e]"
                  >
                    Allow
                  </button>
                  <button
                    type="button"
                    onClick={() => quickRule(row.domain, 'deny')}
                    className="rounded-md border border-[#d0d7de] px-2 py-0.5 text-[11px] font-medium text-[#57606a] hover:border-[#f85149] hover:text-[#f85149] dark:border-[#30363d] dark:text-[#8b949e]"
                  >
                    Deny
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
