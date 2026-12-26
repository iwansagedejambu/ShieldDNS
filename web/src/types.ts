export interface PlanInfo {
  id: 'free' | 'pro' | 'business';
  name: string;
  priceMonthly: number;
  quota: number;
  maxProfiles: number;
  description: string;
}

export interface Invoice {
  id: string;
  plan: string;
  amount_cents: number;
  status: string;
  period: string;
  created_at: string;
}

export interface UserSummary {
  id: number;
  email: string;
  name: string;
  plan: 'free' | 'pro' | 'business';
  monthlyQuota: number;
  apiKey: string;
  createdAt: string;
  usage: {
    month: string;
    queries: number;
    blocked: number;
  };
  profiles: { id: string; name: string; created_at: string }[];
  invoices: Invoice[];
}

export interface SecurityConfig {
  threatIntelligence: boolean;
  aiThreatDetection: boolean;
  googleSafeBrowsing: boolean;
  cryptojacking: boolean;
  dnsRebinding: boolean;
  idnHomograph: boolean;
  typosquatting: boolean;
  dgaProtection: boolean;
  blockNRD: boolean;
  blockParked: boolean;
}

export interface PrivacyConfig {
  blocklists: string[];
  disguisedTrackers: boolean;
  allowAffiliate: boolean;
}

export interface ParentalConfig {
  safeSearch: boolean;
  categories: {
    adult: boolean;
    gambling: boolean;
    social: boolean;
    gaming: boolean;
    streaming: boolean;
  };
}

export interface ProfileSettings {
  logsEnabled: boolean;
  anonymizeIp: boolean;
  blockMode: 'zero' | 'nxdomain';
  retentionDays: number;
  upstream: string;
}

export interface DomainRule {
  id: number;
  list_type: 'allow' | 'deny';
  domain: string;
  enabled: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  userId: number;
  name: string;
  security: SecurityConfig;
  privacy: PrivacyConfig;
  parental: ParentalConfig;
  settings: ProfileSettings;
  allowlist: DomainRule[];
  denylist: DomainRule[];
  createdAt: string;
}

export interface BlocklistItem {
  id: string;
  name: string;
  description: string;
  category: string;
  count: number;
  lastSyncedAt: string | null;
}

export interface QueryLog {
  id: number;
  deviceName: string;
  domain: string;
  queryType: string;
  status: 'allowed' | 'blocked';
  reason: string;
  clientIp: string;
  latencyMs: number;
  createdAt: string;
}

export interface AnalyticsData {
  totals: {
    total: number;
    blocked: number;
    allowed: number;
    blockRate: number;
    avgLatency: number;
  };
  usage: {
    month: string;
    queries: number;
    blocked: number;
  };
  monthlyQuota: number;
  topDomains: { domain: string; count: number }[];
  topBlocked: { domain: string; reason: string; count: number }[];
  topDevices: { name: string; count: number; blocked: number }[];
  topReasons: { reason: string; count: number }[];
  timeline: { bucket: string; total: number; blocked: number }[];
}

export interface DnsTestResult {
  Status: number;
  Question: { name: string; type: string }[];
  Answer: { name: string; type: string; TTL: number; data: string }[];
  ShieldDNS: {
    status: 'allowed' | 'blocked';
    reason: string;
    latencyMs: number;
    profileId: string | null;
    deviceName: string;
  };
}
