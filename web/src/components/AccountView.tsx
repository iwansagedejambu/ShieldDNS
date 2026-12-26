import React, { useState } from 'react';
import { Check, ChevronRight, Copy, Eye, EyeOff, RefreshCw, Trash2 } from 'lucide-react';
import { apiFetch } from '../api';
import { SUPABASE_URL, isSupabaseConfigured } from '../supabase';
import type { PlanInfo, UserSummary } from '../types';

interface AccountViewProps {
  user: UserSummary;
  plans: Record<string, PlanInfo>;
  onUserUpdated: (user: UserSummary) => void;
  onSelectProfile: (profileId: string) => void;
  onDeleted: () => void;
  onNotify: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

export const AccountView: React.FC<AccountViewProps> = ({
  user,
  plans,
  onUserUpdated,
  onSelectProfile,
  onDeleted,
  onNotify,
}) => {
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);
  const [planBusy, setPlanBusy] = useState(false);

  const initials = (user.name || user.email || 'S')
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const totalUsed = user.usage.queries;
  const blockedUsed = user.usage.blocked;
  const allowedUsed = Math.max(0, totalUsed - blockedUsed);
  const quotaPct = Math.min(100, Number(((totalUsed / user.monthlyQuota) * 100).toFixed(2)));
  const allowedPct = Math.min(100, (allowedUsed / user.monthlyQuota) * 100);
  const blockedPct = Math.min(100 - allowedPct, (blockedUsed / user.monthlyQuota) * 100);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: UserSummary }>('/api/account', {
        method: 'PATCH',
        body: JSON.stringify({ name, email }),
      });
      onUserUpdated(res.user);
      onNotify('Informasi akun diperbarui');
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan akun', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch<{ message: string }>('/api/account/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      onNotify('Password diperbarui');
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengubah password', 'error');
    }
  };

  const handleSwitchPlan = async (planId: string) => {
    if (planId === user.plan) return;
    setPlanBusy(true);
    try {
      const res = await apiFetch<{ user: UserSummary; message: string }>('/api/account/plan', {
        method: 'POST',
        body: JSON.stringify({ plan: planId }),
      });
      onUserUpdated(res.user);
      onNotify(res.message);
    } finally {
      setPlanBusy(false);
    }
  };

  const handleRegenKey = async () => {
    if (!confirm('Generate ulang API Key? Key lama tidak akan berlaku lagi.')) return;
    const res = await apiFetch<{ user: UserSummary }>('/api/account/apikey/regenerate', { method: 'POST' });
    onUserUpdated(res.user);
    onNotify('API Key baru dibuat', 'info');
  };

  const handleCopyKey = () => {
    navigator.clipboard.writeText(user.apiKey);
    setCopiedKey(true);
    onNotify('API Key tersalin');
    setTimeout(() => setCopiedKey(false), 1800);
  };

  const handleDeleteAccount = async () => {
    if (!confirm('Hapus akun beserta semua profil & log DNS secara permanen?')) return;
    await apiFetch('/api/account', { method: 'DELETE' });
    onDeleted();
  };

  const planList = Object.values(plans);

  return (
    <div className="animate-apple-enter space-y-10">
      {/* Header + Compact Identity Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d0d7de] pb-6 dark:border-[#21262d]">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#d0d7de] bg-white font-mono text-[15px] font-semibold text-[#1f2328] dark:border-[#30363d] dark:bg-[#161b22] dark:text-[#f0f6fc]">
            {initials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[24px] font-semibold tracking-[-0.03em] text-[#1f2328] dark:text-[#f0f6fc]">
                {user.name || 'Account'}
              </h1>
              <span className="rounded-md border border-[#d0d7de] bg-[#f6f8fa] px-2 py-0.5 font-mono text-[11px] font-medium uppercase text-[#57606a] dark:border-[#30363d] dark:bg-[#161b22] dark:text-[#79c0ff]">
                {plans[user.plan]?.name || user.plan}
              </span>
            </div>
            <p className="mt-0.5 text-[13px] text-[#57606a] dark:text-[#8b949e]">
              {user.email} · {user.profiles.length} profil aktif · sejak {user.createdAt.slice(0, 10)}
            </p>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-[12px] text-[#6e7681]">Billing period {user.usage.month}</span>
          {isSupabaseConfigured && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#161b22] px-2 py-0.5 font-mono text-[11px] text-[#3fb950]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#3fb950]" />
              Supabase · {SUPABASE_URL.replace('https://', '')}
            </span>
          )}
        </div>
      </div>

      {/* Monthly Quota & Plan */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">
            Monthly Quota &amp; Subscription
          </h2>
          <span className="font-mono text-[12px] tabular-nums text-[#57606a] dark:text-[#8b949e]">
            <strong className="text-[#1f2328] dark:text-[#f0f6fc]">{totalUsed.toLocaleString()}</strong> /{' '}
            {user.monthlyQuota.toLocaleString()} queries ({quotaPct}%)
          </span>
        </div>

        <div className="surface-panel rounded-xl p-5">
          {/* Segmented Quota Bar */}
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#eaeef2] dark:bg-[#0d1117]">
            {allowedUsed > 0 && (
              <div
                className="h-full bg-[#58a6ff]"
                style={{ width: `${Math.max(allowedPct, 1.5)}%` }}
                title={`Allowed: ${allowedUsed.toLocaleString()}`}
              />
            )}
            {blockedUsed > 0 && (
              <div
                className="h-full bg-[#f85149]"
                style={{ width: `${Math.max(blockedPct, 1.5)}%` }}
                title={`Blocked: ${blockedUsed.toLocaleString()}`}
              />
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-5 text-[12px] text-[#57606a] dark:text-[#8b949e]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-[#58a6ff]" /> Allowed ({allowedUsed.toLocaleString()})
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-[#f85149]" /> Blocked ({blockedUsed.toLocaleString()})
            </span>
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-[#30363d]" /> Remaining ({Math.max(0, user.monthlyQuota - totalUsed).toLocaleString()})
            </span>
          </div>

          {/* Plan Table / Row Comparison */}
          <div className="mt-5 grid gap-3 border-t border-[#d0d7de] pt-5 md:grid-cols-3 dark:border-[#21262d]">
            {planList.map((p) => {
              const active = p.id === user.plan;
              return (
                <div
                  key={p.id}
                  className={`flex flex-col justify-between rounded-lg border p-4 ${
                    active
                      ? 'border-[#58a6ff] bg-[#58a6ff]/[0.06]'
                      : 'border-[#d0d7de] bg-[#f6f8fa]/50 dark:border-[#30363d] dark:bg-[#0d1117]/60'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">{p.name}</span>
                      {active && <Check className="h-4 w-4 text-[#58a6ff]" />}
                    </div>
                    <p className="mt-2 font-mono text-[22px] font-semibold tabular-nums text-[#1f2328] dark:text-[#f0f6fc]">
                      {p.priceMonthly === 0 ? '$0' : `$${p.priceMonthly.toFixed(2)}`}
                      <span className="text-[12px] font-normal text-[#8b949e]">/mo</span>
                    </p>
                    <p className="mt-1.5 text-[12px] leading-relaxed text-[#57606a] dark:text-[#8b949e]">
                      {p.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={active || planBusy}
                    onClick={() => handleSwitchPlan(p.id)}
                    className={`mt-4 w-full rounded-lg py-1.5 text-[12px] font-semibold transition ${
                      active
                        ? 'cursor-default border border-[#58a6ff]/40 text-[#58a6ff]'
                        : 'bg-[#1f2328] text-white hover:bg-[#32383f] dark:bg-[#21262d] dark:text-[#f0f6fc] dark:hover:bg-[#30363d]'
                    }`}
                  >
                    {active ? 'Current Plan' : `Switch to ${p.name}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Account Info & Password */}
      <div className="grid gap-6 md:grid-cols-2">
        <form onSubmit={handleSaveProfile} className="surface-panel space-y-4 rounded-xl p-5">
          <h2 className="text-[14px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Profile Details</h2>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[12px] text-[#57606a] dark:text-[#8b949e]">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#57606a] dark:text-[#8b949e]">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-lg bg-[#1f2328] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#32383f] dark:bg-[#f0f6fc] dark:text-[#0d1117] dark:hover:bg-white"
          >
            Save Changes
          </button>
        </form>

        <form onSubmit={handleChangePassword} className="surface-panel space-y-4 rounded-xl p-5">
          <h2 className="text-[14px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Password</h2>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-[12px] text-[#57606a] dark:text-[#8b949e]">Current Password</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[12px] text-[#57606a] dark:text-[#8b949e]">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 text-[13px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
              />
            </div>
          </div>
          <button
            type="submit"
            className="rounded-lg border border-[#d0d7de] px-4 py-1.5 text-[12px] font-semibold text-[#1f2328] hover:bg-[#f6f8fa] dark:border-[#30363d] dark:text-[#f0f6fc] dark:hover:bg-[#21262d]"
          >
            Update Password
          </button>
        </form>
      </div>

      {/* API Key & Configurations */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="surface-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">API Key</h2>
            <code className="font-mono text-[11px] text-[#8b949e]">X-Api-Key</code>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <input
              type={showKey ? 'text' : 'password'}
              readOnly
              value={user.apiKey}
              className="flex-1 rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-1.5 font-mono text-[12px] text-[#1f2328] dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#e6edf3]"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="rounded-lg border border-[#d0d7de] p-2 text-[#57606a] hover:bg-[#f6f8fa] dark:border-[#30363d] dark:text-[#8b949e] dark:hover:bg-[#21262d]"
            >
              {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleCopyKey}
              className="rounded-lg border border-[#d0d7de] p-2 text-[#57606a] hover:bg-[#f6f8fa] dark:border-[#30363d] dark:text-[#8b949e] dark:hover:bg-[#21262d]"
            >
              {copiedKey ? <Check className="h-3.5 w-3.5 text-[#3fb950]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
          <button
            type="button"
            onClick={handleRegenKey}
            className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#0969da] hover:underline dark:text-[#58a6ff]"
          >
            <RefreshCw className="h-3 w-3" />
            Regenerate key
          </button>
        </section>

        <section className="surface-panel overflow-hidden rounded-xl">
          <div className="border-b border-[#d0d7de] px-5 py-3 dark:border-[#21262d]">
            <h2 className="text-[14px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">
              Configurations ({user.profiles.length})
            </h2>
          </div>
          <div className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
            {user.profiles.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectProfile(p.id)}
                className="flex w-full items-center justify-between px-5 py-3 text-left transition hover:bg-[#f6f8fa] dark:hover:bg-[#21262d]/60"
              >
                <span className="text-[13px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">{p.name}</span>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-[#f6f8fa] px-2 py-0.5 font-mono text-[11px] text-[#57606a] dark:bg-[#0d1117] dark:text-[#79c0ff]">
                    {p.id}
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#6e7681]" />
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* Billing Table */}
      {user.invoices.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-[13px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">Billing History</h2>
          <div className="surface-panel overflow-hidden rounded-xl">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-[#d0d7de] text-[11px] uppercase tracking-wider text-[#6e7681] dark:border-[#21262d]">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Invoice</th>
                  <th className="px-4 py-2.5 font-medium">Period</th>
                  <th className="px-4 py-2.5 font-medium">Plan</th>
                  <th className="px-4 py-2.5 text-right font-medium">Amount</th>
                  <th className="px-4 py-2.5 text-right font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#d0d7de] dark:divide-[#21262d]">
                {user.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-4 py-3 font-mono text-[12px] text-[#1f2328] dark:text-[#f0f6fc]">{inv.id}</td>
                    <td className="px-4 py-3 font-mono text-[12px] text-[#57606a] dark:text-[#8b949e]">{inv.period}</td>
                    <td className="px-4 py-3 capitalize text-[#57606a] dark:text-[#c9d1d9]">{inv.plan}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#1f2328] dark:text-[#f0f6fc]">
                      ${(inv.amount_cents / 100).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="rounded-md bg-[#238636]/15 px-2 py-0.5 font-mono text-[11px] font-medium text-[#3fb950]">
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Danger Zone */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#f85149]/35 bg-[#f85149]/[0.05] p-5">
        <div>
          <p className="text-[14px] font-semibold text-[#f85149]">Delete Account</p>
          <p className="mt-0.5 text-[12px] text-[#57606a] dark:text-[#8b949e]">
            Menghapus permanen akun, seluruh profil DNS, aturan allowlist/denylist, dan log.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDeleteAccount}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#f85149]/50 px-3.5 py-1.5 text-[12px] font-semibold text-[#f85149] transition hover:bg-[#da3633] hover:text-white"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete Permanently
        </button>
      </section>
    </div>
  );
};
