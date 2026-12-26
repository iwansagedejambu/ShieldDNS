import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Ban,
  CheckCircle2,
  ChevronDown,
  EyeOff,
  FileText,
  Film,
  LogOut,
  Menu,
  Moon,
  Plus,
  Router,
  Settings,
  Shield,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from './api';
import { supabase } from './supabase';
import { AccountView } from './components/AccountView';
import { AnalyticsTab, LogsTab } from './components/AnalyticsLogsTabs';
import { AuthView } from './components/AuthView';
import { MotionStudioTab } from './components/MotionStudioTab';
import {
  ParentalTab,
  PrivacyTab,
  RulesListTab,
  SecurityTab,
  SettingsTab,
} from './components/PolicyTabs';
import { SetupTab } from './components/SetupTab';
import { DynamicToast, type ToastMessage } from './components/Toast';
import type { BlocklistItem, PlanInfo, Profile, UserSummary } from './types';

type TabId =
  | 'setup'
  | 'analytics'
  | 'logs'
  | 'security'
  | 'privacy'
  | 'parental'
  | 'denylist'
  | 'allowlist'
  | 'studio'
  | 'settings';

const NAV_GROUPS: {
  title: string;
  items: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[];
}[] = [
  {
    title: 'Overview',
    items: [
      { id: 'setup', label: 'Setup & Connect', icon: Router },
      { id: 'analytics', label: 'Analytics', icon: Activity },
      { id: 'logs', label: 'Live Logs', icon: FileText },
    ],
  },
  {
    title: 'Protection',
    items: [
      { id: 'security', label: 'Security', icon: Shield },
      { id: 'privacy', label: 'Privacy', icon: EyeOff },
      { id: 'parental', label: 'Parental Control', icon: Users },
    ],
  },
  {
    title: 'Rules',
    items: [
      { id: 'denylist', label: 'Denylist', icon: Ban },
      { id: 'allowlist', label: 'Allowlist', icon: CheckCircle2 },
    ],
  },
  {
    title: 'Workspace',
    items: [
      { id: 'studio', label: 'Motion Studio', icon: Film },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export default function App() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<UserSummary | null>(null);
  const [plans, setPlans] = useState<Record<string, PlanInfo>>({});
  const [serverInfo, setServerInfo] = useState({ httpPort: 3000, udpPort: 5354 });
  const [blocklists, setBlocklists] = useState<BlocklistItem[]>([]);

  const [view, setView] = useState<'dashboard' | 'account'>(() =>
    window.location.pathname === '/account' ? 'account' : 'dashboard'
  );
  const [activeProfileId, setActiveProfileId] = useState<string>('');
  const [activeProfile, setActiveProfile] = useState<Profile | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('setup');
  const [refreshKey, setRefreshKey] = useState(0);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [newProfileModal, setNewProfileModal] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [darkMode, setDarkMode] = useState(true);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, text, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const navigateView = (nextView: 'dashboard' | 'account', profileId?: string, tab?: TabId) => {
    setView(nextView);
    setMobileMenuOpen(false);
    if (nextView === 'account') {
      window.history.pushState({}, '', '/account');
    } else {
      const pid = profileId || activeProfileId;
      const nextTab = tab || activeTab;
      if (pid) setActiveProfileId(pid);
      if (tab) setActiveTab(tab);
      window.history.pushState({}, '', pid ? `/${pid}/${nextTab}` : '/');
    }
  };

  const loadAccount = async () => {
    try {
      const res = await apiFetch<{
        user: UserSummary;
        plans: Record<string, PlanInfo>;
        serverInfo: { httpPort: number; udpPort: number };
      }>('/api/account');
      setUser(res.user);
      setPlans(res.plans);
      setServerInfo(res.serverInfo);

      const firstId = res.user.profiles[0]?.id || '';
      setActiveProfileId((prev) => (prev && res.user.profiles.some((p) => p.id === prev) ? prev : firstId));

      const bl = await apiFetch<{ blocklists: BlocklistItem[] }>('/api/blocklists');
      setBlocklists(bl.blocklists);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccount();
  }, []);

  useEffect(() => {
    if (!user || !activeProfileId) return;
    apiFetch<{ profile: Profile }>(`/api/profiles/${activeProfileId}`)
      .then((res) => setActiveProfile(res.profile))
      .catch(() => {});
  }, [user?.id, activeProfileId]);

  const handleUpdateProfile = async (patch: Partial<Profile>) => {
    if (!activeProfile) return;
    const res = await apiFetch<{ profile: Profile }>(`/api/profiles/${activeProfile.id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    setActiveProfile(res.profile);
    if (patch.name && user) {
      setUser({
        ...user,
        profiles: user.profiles.map((p) => (p.id === res.profile.id ? { ...p, name: res.profile.name } : p)),
      });
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProfileName.trim()) return;
    try {
      const res = await apiFetch<{ profile: Profile }>('/api/profiles', {
        method: 'POST',
        body: JSON.stringify({ name: newProfileName.trim() }),
      });
      setNewProfileName('');
      setNewProfileModal(false);
      await loadAccount();
      setActiveProfileId(res.profile.id);
      setActiveProfile(res.profile);
      navigateView('dashboard', res.profile.id, 'setup');
      notify(`Profil "${res.profile.name}" dibuat (${res.profile.id})`);
    } catch (err: unknown) {
      notify(err instanceof Error ? err.message : 'Gagal membuat profil', 'error');
    }
  };

  const handleDeleteProfile = async () => {
    if (!activeProfile) return;
    await apiFetch(`/api/profiles/${activeProfile.id}`, { method: 'DELETE' });
    await loadAccount();
    setActiveTab('setup');
    notify('Konfigurasi dihapus', 'info');
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setUser(null);
    setActiveProfile(null);
    window.history.pushState({}, '', '/');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0d1117] font-mono text-[13px] text-[#8b949e]">
        Loading ShieldDNS...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthView
        onSuccess={(u, p) => {
          setUser(u);
          setPlans(p);
          setActiveProfileId(u.profiles[0]?.id || '');
          apiFetch<{ blocklists: BlocklistItem[] }>('/api/blocklists').then((b) => setBlocklists(b.blocklists));
        }}
      />
    );
  }

  const initials = (user.name || user.email || 'S')
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const quotaPct = Math.min(100, Math.round((user.usage.queries / user.monthlyQuota) * 100));

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-3.5">
      <div>
        {/* Brand Row */}
        <div className="flex items-center justify-between px-2 pb-4 pt-1">
          <button
            type="button"
            onClick={() => navigateView('dashboard', activeProfileId, 'setup')}
            className="flex items-center gap-2.5 text-left"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#d0d7de] bg-[#f6f8fa] text-[#0969da] dark:border-[#30363d] dark:bg-[#161b22] dark:text-[#58a6ff]">
              <Shield className="h-4 w-4" />
            </span>
            <span className="text-[15px] font-semibold tracking-tight text-[#1f2328] dark:text-[#f0f6fc]">
              ShieldDNS
            </span>
          </button>

          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="rounded-lg p-1.5 text-[#656d76] transition hover:bg-[#eaeef2] hover:text-[#1f2328] dark:text-[#8b949e] dark:hover:bg-[#21262d] dark:hover:text-[#f0f6fc]"
            title={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {/* Profile Switcher */}
        <div className="relative mb-5">
          <button
            type="button"
            onClick={() => setProfileMenuOpen(!profileMenuOpen)}
            className="flex w-full items-center justify-between rounded-lg border border-[#d0d7de] bg-white px-3 py-2 text-left transition hover:border-[#8b949e] dark:border-[#30363d] dark:bg-[#161b22] dark:hover:border-[#6e7681]"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="h-2 w-2 shrink-0 rounded-full bg-[#3fb950]" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">
                  {activeProfile?.name || 'Loading...'}
                </p>
                <p className="font-mono text-[11px] text-[#656d76] dark:text-[#8b949e]">{activeProfileId}</p>
              </div>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-[#8b949e]" />
          </button>

          {profileMenuOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setProfileMenuOpen(false)} />
              <div className="surface-panel absolute left-0 right-0 z-20 mt-1.5 rounded-xl p-1 shadow-xl">
                <p className="px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[#6e7681]">
                  Configurations
                </p>
                {user.profiles.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      navigateView('dashboard', p.id);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] transition ${
                      p.id === activeProfileId && view === 'dashboard'
                        ? 'bg-[#eaeef2] font-semibold text-[#1f2328] dark:bg-[#21262d] dark:text-[#f0f6fc]'
                        : 'text-[#57606a] hover:bg-[#f6f8fa] dark:text-[#c9d1d9] dark:hover:bg-[#21262d]/60'
                    }`}
                  >
                    <span className="truncate">{p.name}</span>
                    <span className="font-mono text-[10px] text-[#8b949e]">{p.id}</span>
                  </button>
                ))}
                <div className="my-1 border-t border-[#d0d7de] dark:border-[#30363d]" />
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setNewProfileModal(true);
                  }}
                  className="flex w-full items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#0969da] hover:bg-[#f6f8fa] dark:text-[#58a6ff] dark:hover:bg-[#21262d]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Configuration
                </button>
              </div>
            </>
          )}
        </div>

        {/* Calm Linear/GitHub Left-Rail Navigation */}
        <nav className="space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-1 px-2.5 text-[11px] font-medium text-[#6e7681]">{group.title}</p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = view === 'dashboard' && activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateView('dashboard', activeProfileId, item.id)}
                      className={`relative flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] transition ${
                        active
                          ? 'bg-[#eaeef2] font-semibold text-[#1f2328] dark:bg-[#21262d] dark:text-[#f0f6fc]'
                          : 'font-medium text-[#57606a] hover:bg-[#eaeef2]/60 hover:text-[#1f2328] dark:text-[#8b949e] dark:hover:bg-[#161b22] dark:hover:text-[#e6edf3]'
                      }`}
                    >
                      {active && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-r bg-[#58a6ff]" />
                      )}
                      <Icon className={`h-4 w-4 ${active ? 'text-[#0969da] dark:text-[#58a6ff]' : 'text-[#8b949e]'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Account Rail */}
      <div className="mt-6 space-y-1 border-t border-[#d0d7de] pt-3 dark:border-[#21262d]">
        <button
          type="button"
          onClick={() => navigateView('account')}
          className={`flex w-full items-center gap-2.5 rounded-lg p-2 text-left transition ${
            view === 'account'
              ? 'bg-[#eaeef2] text-[#1f2328] dark:bg-[#21262d] dark:text-[#f0f6fc]'
              : 'hover:bg-[#eaeef2]/60 dark:hover:bg-[#161b22]'
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#d0d7de] bg-[#f6f8fa] font-mono text-[11px] font-semibold text-[#1f2328] dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-[#1f2328] dark:text-[#f0f6fc]">
              {user.name || user.email}
            </p>
            <p className="font-mono text-[11px] tabular-nums text-[#656d76] dark:text-[#8b949e]">
              {plans[user.plan]?.name || user.plan} · {quotaPct}%
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#656d76] transition hover:bg-[#f85149]/10 hover:text-[#f85149] dark:text-[#8b949e]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f8fa] text-[#1f2328] dark:bg-[#0d1117] dark:text-[#e6edf3]">
      <DynamicToast toast={toast} />

      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-[#d0d7de] bg-white/95 px-4 backdrop-blur lg:hidden dark:border-[#21262d] dark:bg-[#0d1117]/95">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="rounded-lg p-1.5 text-[#1f2328] dark:text-[#f0f6fc]"
        >
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-[14px] font-semibold">
          {view === 'account' ? 'Account' : activeProfile?.name || 'ShieldDNS'}
        </span>
        <button
          type="button"
          onClick={() => setDarkMode(!darkMode)}
          className="rounded-lg p-1.5 text-[#8b949e]"
        >
          {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/55" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 h-full w-[264px] overflow-y-auto border-r border-[#d0d7de] bg-[#f6f8fa] dark:border-[#21262d] dark:bg-[#0d1117]">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-3 rounded-lg p-1.5 text-[#8b949e] hover:bg-[#21262d]"
            >
              <X className="h-4 w-4" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="mx-auto flex max-w-[1400px]">
        {/* Desktop Sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 overflow-y-auto border-r border-[#d0d7de] bg-[#f6f8fa] lg:block dark:border-[#21262d] dark:bg-[#0d1117]">
          {SidebarContent}
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 px-6 py-8 sm:px-10 lg:px-12">
          <div className="mx-auto max-w-4xl">
            {view === 'account' ? (
              <AccountView
                user={user}
                plans={plans}
                onUserUpdated={setUser}
                onSelectProfile={(pid) => navigateView('dashboard', pid, 'setup')}
                onDeleted={() => setUser(null)}
                onNotify={notify}
              />
            ) : activeProfile ? (
              <>
                {activeTab === 'setup' && (
                  <SetupTab
                    profile={activeProfile}
                    httpPort={serverInfo.httpPort}
                    udpPort={serverInfo.udpPort}
                    onQueried={() => {
                      setRefreshKey((k) => k + 1);
                      loadAccount();
                    }}
                    onNotify={notify}
                  />
                )}
                {activeTab === 'security' && <SecurityTab profile={activeProfile} onUpdate={handleUpdateProfile} />}
                {activeTab === 'privacy' && (
                  <PrivacyTab
                    profile={activeProfile}
                    blocklists={blocklists}
                    onUpdate={handleUpdateProfile}
                    onBlocklistsRefresh={setBlocklists}
                    onNotify={notify}
                  />
                )}
                {activeTab === 'parental' && <ParentalTab profile={activeProfile} onUpdate={handleUpdateProfile} />}
                {activeTab === 'denylist' && (
                  <RulesListTab
                    profile={activeProfile}
                    listType="deny"
                    onProfileChange={setActiveProfile}
                    onNotify={notify}
                  />
                )}
                {activeTab === 'allowlist' && (
                  <RulesListTab
                    profile={activeProfile}
                    listType="allow"
                    onProfileChange={setActiveProfile}
                    onNotify={notify}
                  />
                )}
                {activeTab === 'analytics' && <AnalyticsTab profileId={activeProfile.id} refreshKey={refreshKey} />}
                {activeTab === 'logs' && (
                  <LogsTab
                    profile={activeProfile}
                    refreshKey={refreshKey}
                    onProfileChange={setActiveProfile}
                    onNotify={notify}
                  />
                )}
                {activeTab === 'studio' && <MotionStudioTab profile={activeProfile} onNotify={notify} />}
                {activeTab === 'settings' && (
                  <SettingsTab
                    profile={activeProfile}
                    canDelete={user.profiles.length > 1}
                    onUpdate={handleUpdateProfile}
                    onDelete={handleDeleteProfile}
                    onNotify={notify}
                  />
                )}
              </>
            ) : (
              <div className="py-16 text-center font-mono text-[13px] text-[#8b949e]">Loading profile...</div>
            )}
          </div>
        </main>
      </div>

      {/* Create New Configuration Modal */}
      {newProfileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleCreateProfile}
            className="surface-panel animate-apple-enter w-full max-w-sm rounded-xl p-6 shadow-2xl"
          >
            <h3 className="text-[16px] font-semibold text-[#1f2328] dark:text-[#f0f6fc]">New Configuration</h3>
            <p className="mt-1 text-[13px] text-[#656d76] dark:text-[#8b949e]">
              Buat profil DNS baru dengan ID 6-karakter dan aturan terpisah.
            </p>
            <input
              type="text"
              required
              autoFocus
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              placeholder="Contoh: Wi-Fi Tamu / Kantor"
              className="mt-4 w-full rounded-lg border border-[#d0d7de] bg-[#f6f8fa] px-3 py-2 text-[14px] text-[#1f2328] focus:border-[#58a6ff] focus:outline-none dark:border-[#30363d] dark:bg-[#0d1117] dark:text-[#f0f6fc]"
            />
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewProfileModal(false)}
                className="rounded-lg border border-[#d0d7de] px-3.5 py-1.5 text-[12px] font-medium text-[#57606a] hover:bg-[#f6f8fa] dark:border-[#30363d] dark:text-[#8b949e] dark:hover:bg-[#21262d]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#f0f6fc] px-4 py-1.5 text-[12px] font-semibold text-[#0d1117] transition hover:bg-white"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
