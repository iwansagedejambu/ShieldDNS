-- ShieldDNS — Supabase Postgres Schema & Row Level Security (RLS)
-- Jalankan file ini di Supabase Dashboard -> SQL Editor -> New Query -> Run

create extension if not exists pgcrypto;

-- 1. Accounts (linked 1:1 with Supabase auth.users)
create table if not exists public.accounts (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  name text not null default '',
  plan text not null default 'free' check (plan in ('free', 'pro', 'business')),
  monthly_quota integer not null default 300000,
  api_key text unique not null default ('sdns_' || encode(gen_random_bytes(20), 'hex')),
  created_at timestamptz not null default now()
);

-- 2. DNS Profiles (6-char hex ID like NextDNS)
create table if not exists public.profiles (
  id text primary key default encode(gen_random_bytes(3), 'hex'),
  user_id uuid not null references public.accounts(id) on delete cascade,
  name text not null default 'Home Router',
  security jsonb not null default '{
    "threatIntelligence": true,
    "aiThreatDetection": true,
    "googleSafeBrowsing": true,
    "cryptojacking": true,
    "dnsRebinding": true,
    "idnHomograph": true,
    "typosquatting": true,
    "dgaProtection": true,
    "blockNRD": true,
    "blockParked": false
  }'::jsonb,
  privacy jsonb not null default '{
    "blocklists": ["shielddns-ads", "adguard-dns"],
    "disguisedTrackers": true,
    "allowAffiliate": false
  }'::jsonb,
  parental jsonb not null default '{
    "safeSearch": false,
    "categories": {
      "adult": false,
      "gambling": true,
      "social": false,
      "gaming": false,
      "streaming": false
    }
  }'::jsonb,
  settings jsonb not null default '{
    "logsEnabled": true,
    "anonymizeIp": false,
    "blockMode": "zero",
    "retentionDays": 30,
    "upstream": "https://cloudflare-dns.com/dns-query"
  }'::jsonb,
  created_at timestamptz not null default now()
);

-- 3. Allowlist & Denylist Rules
create table if not exists public.profile_rules (
  id bigint generated always as identity primary key,
  profile_id text not null references public.profiles(id) on delete cascade,
  list_type text not null check (list_type in ('allow', 'deny')),
  domain text not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (profile_id, list_type, domain)
);

-- 4. DNS Query Logs
create table if not exists public.query_logs (
  id bigint generated always as identity primary key,
  profile_id text not null references public.profiles(id) on delete cascade,
  user_id uuid not null references public.accounts(id) on delete cascade,
  device_name text not null default 'Default',
  domain text not null,
  query_type text not null default 'A',
  status text not null check (status in ('allowed', 'blocked')),
  reason text not null default '',
  client_ip text not null default '',
  latency_ms integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_query_logs_profile_time on public.query_logs(profile_id, created_at desc);

-- 5. Monthly Quota Usage
create table if not exists public.monthly_usage (
  user_id uuid not null references public.accounts(id) on delete cascade,
  month text not null,
  queries integer not null default 0,
  blocked integer not null default 0,
  primary key (user_id, month)
);

-- 6. Billing Invoices
create table if not exists public.invoices (
  id text primary key,
  user_id uuid not null references public.accounts(id) on delete cascade,
  plan text not null,
  amount_cents integer not null default 0,
  status text not null default 'paid',
  period text not null,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.accounts enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_rules enable row level security;
alter table public.query_logs enable row level security;
alter table public.monthly_usage enable row level security;
alter table public.invoices enable row level security;

-- RLS Policies: users only access their own data
create policy "accounts_own" on public.accounts
  for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "profiles_own" on public.profiles
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "rules_own" on public.profile_rules
  for all using (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
  ) with check (
    exists (select 1 from public.profiles p where p.id = profile_id and p.user_id = auth.uid())
  );

create policy "logs_own" on public.query_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "usage_own" on public.monthly_usage
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "invoices_own" on public.invoices
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Auto-provision account + default DNS profile on Supabase Auth signup
create or replace function public.handle_new_shielddns_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_month text := to_char(now() at time zone 'utc', 'YYYY-MM');
begin
  insert into public.accounts (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'name', split_part(coalesce(new.email, 'user'), '@', 1))
  )
  on conflict (id) do nothing;

  insert into public.profiles (user_id, name)
  values (new.id, 'Default Router');

  insert into public.invoices (id, user_id, plan, amount_cents, status, period)
  values ('INV-' || replace(v_month, '-', '') || '-' || left(new.id::text, 6), new.id, 'free', 0, 'paid', v_month)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_shielddns_user();
