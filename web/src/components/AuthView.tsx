import React, { useState } from 'react';
import { ArrowRight, Lock, Mail, Shield, User } from 'lucide-react';
import { apiFetch } from '../api';
import { isSupabaseConfigured, supabase } from '../supabase';
import type { PlanInfo, UserSummary } from '../types';
import { EditorialSculpturePrism } from './Editorial3D';

interface AuthViewProps {
  onSuccess: (user: UserSummary, plans: Record<string, PlanInfo>) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('demo@shielddns.io');
  const [password, setPassword] = useState('demo12345');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();

      // Use real Supabase Auth when configured (except built-in local demo shortcut)
      if (supabase && cleanEmail !== 'demo@shielddns.io') {
        if (mode === 'register') {
          const { data, error: sbErr } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: { data: { name: name.trim() || cleanEmail.split('@')[0] } },
          });
          if (sbErr) throw new Error(sbErr.message);
          if (!data.session) {
            setNotice('Akun Supabase berhasil dibuat. Cek inbox email kamu untuk konfirmasi, lalu Sign In.');
            setMode('login');
            return;
          }
          const acct = await apiFetch<{ user: UserSummary; plans: Record<string, PlanInfo> }>('/api/account');
          onSuccess(acct.user, acct.plans);
          return;
        } else {
          const { data, error: sbErr } = await supabase.auth.signInWithPassword({
            email: cleanEmail,
            password,
          });
          if (!sbErr && data.session) {
            const acct = await apiFetch<{ user: UserSummary; plans: Record<string, PlanInfo> }>('/api/account');
            onSuccess(acct.user, acct.plans);
            return;
          }
          // Fall back to local auth if user registered locally before Supabase was linked
          try {
            const res = await apiFetch<{ user: UserSummary; plans: Record<string, PlanInfo> }>('/api/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email: cleanEmail, password }),
            });
            onSuccess(res.user, res.plans);
            return;
          } catch {
            throw new Error(sbErr?.message || 'Email atau password salah.');
          }
        }
      }

      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = mode === 'login' ? { email: cleanEmail, password } : { email: cleanEmail, password, name };
      const res = await apiFetch<{ user: UserSummary; plans: Record<string, PlanInfo> }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      });
      onSuccess(res.user, res.plans);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#0d1117] text-[#e6edf3]">
      {/* Minimal Header */}
      <header className="border-b border-[#21262d] px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#21262d] text-[#58a6ff] ring-1 ring-[#30363d]">
              <Shield className="h-4 w-4" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-[#f0f6fc]">ShieldDNS</span>
          </div>
          <div className="flex items-center gap-3 font-mono text-[12px] text-[#8b949e]">
            {isSupabaseConfigured && (
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[#30363d] bg-[#161b22] px-2.5 py-0.5 text-[11px] text-[#3fb950]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#3fb950]" />
                Supabase Auth Connected
              </span>
            )}
            <span className="hidden sm:inline">RFC 8484 DoH · UDP :5354</span>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-6 py-12 lg:grid-cols-12">
        {/* Left: Calm, Concrete Product Overview (no buzzwords, no glow blobs) */}
        <div className="hidden space-y-6 lg:col-span-7 lg:block">
          <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#58a6ff]">
            Self-hosted DNS Firewall &amp; DoH Server
          </p>
          <h1
            className="text-4xl leading-[1.08] tracking-[-0.03em] text-[#f0f6fc] xl:text-5xl"
            style={{ fontVariationSettings: '"wght" 760, "wdth" 106' }}
          >
            Block ads, trackers, and newly registered phishing domains at the DNS layer.
          </h1>
          <p className="max-w-xl text-[15px] leading-relaxed text-[#8b949e]">
            Jalankan resolver DoH pribadi untuk MikroTik, laptop, dan ponsel. Kelola profil per jaringan, kuota bulanan, dan log query real-time dari satu tempat.
          </p>

          <div className="grid max-w-xl grid-cols-3 divide-x divide-[#21262d] border-y border-[#21262d] py-4">
            <div className="pr-4">
              <p className="font-mono text-[20px] font-semibold tabular-nums text-[#f0f6fc]">300k</p>
              <p className="mt-0.5 text-[12px] text-[#8b949e]">Free queries / month</p>
            </div>
            <div className="px-4">
              <p className="font-mono text-[20px] font-semibold tabular-nums text-[#f0f6fc]">RFC 8484</p>
              <p className="mt-0.5 text-[12px] text-[#8b949e]">Binary &amp; JSON DoH</p>
            </div>
            <div className="pl-4">
              <p className="font-mono text-[20px] font-semibold tabular-nums text-[#f0f6fc]">SQLite</p>
              <p className="mt-0.5 text-[12px] text-[#8b949e]">Zero external DB</p>
            </div>
          </div>

          <div className="max-w-md pt-2">
            <EditorialSculpturePrism className="h-44 w-full opacity-95" />
          </div>
        </div>

        {/* Right: Clean Sign-In Panel */}
        <div className="mx-auto w-full max-w-[400px] lg:col-span-5">
          <div className="surface-panel rounded-xl p-6 sm:p-7">
            <div className="mb-6 grid grid-cols-2 rounded-lg border border-[#30363d] bg-[#0d1117] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`rounded-md py-1.5 text-[13px] font-medium transition ${
                  mode === 'login' ? 'bg-[#21262d] text-[#f0f6fc]' : 'text-[#8b949e] hover:text-[#e6edf3]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setEmail('');
                  setPassword('');
                  setError('');
                }}
                className={`rounded-md py-1.5 text-[13px] font-medium transition ${
                  mode === 'register' ? 'bg-[#21262d] text-[#f0f6fc]' : 'text-[#8b949e] hover:text-[#e6edf3]'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-[#f85149]/40 bg-[#f85149]/10 px-3.5 py-2.5 text-[13px] text-[#ff7b72]">
                {error}
              </div>
            )}
            {notice && (
              <div className="mb-4 rounded-lg border border-[#3fb950]/40 bg-[#238636]/15 px-3.5 py-2.5 text-[13px] text-[#3fb950]">
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-[12px] font-medium text-[#c9d1d9]">Name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6e7681]" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                      className="w-full rounded-lg border border-[#30363d] bg-[#0d1117] py-2 pl-9 pr-3 text-[14px] text-[#f0f6fc] placeholder:text-[#6e7681] focus:border-[#58a6ff] focus:outline-none focus:ring-2 focus:ring-[#58a6ff]/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#c9d1d9]">Email</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6e7681]" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@domain.com"
                    className="w-full rounded-lg border border-[#30363d] bg-[#0d1117] py-2 pl-9 pr-3 text-[14px] text-[#f0f6fc] placeholder:text-[#6e7681] focus:border-[#58a6ff] focus:outline-none focus:ring-2 focus:ring-[#58a6ff]/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-medium text-[#c9d1d9]">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#6e7681]" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-lg border border-[#30363d] bg-[#0d1117] py-2 pl-9 pr-3 text-[14px] text-[#f0f6fc] placeholder:text-[#6e7681] focus:border-[#58a6ff] focus:outline-none focus:ring-2 focus:ring-[#58a6ff]/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#f0f6fc] py-2.5 text-[14px] font-semibold text-[#0d1117] transition hover:bg-white active:scale-[0.99] disabled:opacity-50"
              >
                {loading ? 'Signing in...' : mode === 'login' ? 'Sign In' : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            {mode === 'login' && (
              <div className="mt-5 flex items-center justify-between border-t border-[#21262d] pt-4 text-[12px]">
                <span className="font-mono text-[#8b949e]">demo@shielddns.io / demo12345</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmail('demo@shielddns.io');
                    setPassword('demo12345');
                  }}
                  className="font-medium text-[#58a6ff] hover:underline"
                >
                  Use demo
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <footer className="border-t border-[#21262d] px-6 py-3 text-center font-mono text-[11px] text-[#6e7681]">
        ShieldDNS · Local Instance on localhost:3000
      </footer>
    </div>
  );
};
