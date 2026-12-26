# ShieldDNS — Multi-User Cloud DNS & DoH SaaS Platform

Platform Cloud DNS / DoH full-stack yang terinspirasi dari **NextDNS (`my.nextdns.io`)** dengan:
- **Multi-User SaaS & Halaman `/account`:** Registrasi/login akun, profil manajemen multi-konfigurasi (ID 6-karakter unik), pelacakan kuota query bulanan (`Free 300.000/bln`, `Pro`, `Business`), riwayat invoice, serta personal API Key.
- **Live Engine DNS & DoH (RFC 8484 + DoH JSON + UDP):**
  - Endpoint DoH per profil: `POST/GET /dns-query/:profileId` & `/dns-query/:profileId/:deviceName`
  - UDP DNS server lokal (default port `5354`, bisa diubah ke `53` via env `DNS_UDP_PORT=53`)
  - Proteksi Security (Threat Intel, NRD, Cryptojacking, DNS Rebinding, IDN Homograph, Typosquatting), Privacy Blocklists (dengan **Sync Live**), Parental Control, Denylist, Allowlist, Analytics, dan Logs real-time.

## Menjalankan Secara Lokal

```bash
# Install dependensi (sekali saja)
npm run install:all

# Build frontend & jalankan server tunggal (Web UI + API + DoH + UDP DNS)
npm run build
npm start
```

Buka **`http://localhost:3000`** (atau `/account`) di browser.
- **Akun Demo:** `demo@shielddns.io` / `demo12345`

## Deploy ke VPS Publik (untuk MikroTik / Android / Publik)
1. Pasang Node.js 24+ di VPS Linux, clone folder ini, lalu jalankan `npm run install:all && npm run build`.
2. Jalankan dengan env produksi:
   ```bash
   NODE_ENV=production SHIELDDNS_SECRET="<random-secret-panjang>" PORT=3000 DNS_UDP_PORT=53 npm start
   ```
3. Pasang **Caddy** di depan port `3000` untuk HTTPS otomatis (Let's Encrypt):
   ```caddy
   dns.domainkamu.com {
       reverse_proxy localhost:3000
   }
   ```
4. Arahkan MikroTik RouterOS ke `https://dns.domainkamu.com/dns-query/<PROFILE_ID>/MikroTik-hAP`.
