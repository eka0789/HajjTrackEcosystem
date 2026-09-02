# Security Threat Model — HajjTrack Ecosystem

Pendamping [`data_privacy_security.md`](./data_privacy_security.md) dari sudut pandang **penyerang**. Memakai kerangka STRIDE (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege). Setiap ancaman dipetakan ke kontrol & status saat ini.

> Konteks: review 2026-07-14 menemukan celah kritis (secret leak, backdoor auth, RLS allow-all). Dokumen ini menyusun ulang temuan tersebut sebagai ancaman terstruktur. Lihat [`production_readiness_checklist.md`](./production_readiness_checklist.md) untuk aksi.

---

## 1. Lingkup & Aset

**Aset berharga:**
- Data jamaah: identitas (NIK), lokasi presisi, kesehatan.
- Credential: `SUPABASE_SERVICE_ROLE_KEY` (full admin).
- Operasional: panic event (integritas harus dijaga — panic palsu = chaos lapangan).
- Multi-tenant isolation: data antar KBIH tidak boleh bocor.

**Trust boundary:**
- Internet ↔ Web Admin (Vercel)
- Mobile/Device ↔ API Gateway / IoT Bridge
- Services ↔ Supabase (Postgres + Auth)
- IoT Bridge ↔ MQTT Broker ↔ Gelang/HP

---

## 2. Ancaman (STRIDE)

### S — Spoofing

| ID | Ancaman | Vektor | Kontrol | Status |
|---|---|---|---|---|
| S1 | Penyerang menyamar sbg jamaah & trigger panic | Endpoint `/panic` tanpa auth device | Device token/signature per gelang | ❌ belum |
| S2 | Login dengan akun orang lain | Password lemah / credential stuffing | Supabase Auth + rate limit + MFA (target) | 🟡 sebagian |
| S3 | Service memalsukan identity ke Supabase | `service_role` bocor | Rotasi + .gitignore + purge history | ❌ Fase 0 |

### T — Tampering

| ID | Ancaman | Kontrol | Status |
|---|---|---|---|
| T1 | Modifikasi telemetry lokasi (spoof GPS) | Validasi range + cross-check gateway | ❌ belum |
| T2 | Manipulasi checklist/incident via API | Auth + RBAC + RLS | ❌ Fase 1 |
| T3 | Tamper broadcast KBIH | Verifikasi `kbih_admin` role | ❌ Fase 1 |

### R — Repudiation

| ID | Ancaman | Kontrol | Status |
|---|---|---|---|
| R1 | Petugas menolak pernah resolve incident | Audit log `handled_by` + `resolved_at` | 🟡 schema ada, logging perlu |
| R2 | Jamaah menyangkal trigger panic | Log event dengan `device_id` + `ts` | 🟡 |

### I — Information Disclosure

| ID | Ancaman | Kontrol | Status |
|---|---|---|---|
| I1 | Baca seluruh DB via `service_role` bocor | Rotasi key, purge history | ❌ Fase 0 (kritis) |
| I2 | Lihat data tenant lain | RLS ketat per `tenant_id` | ❌ Fase 1b (RLS allow-all) |
| I3 | Lokasi jamaah di-scrape via API | Auth + rate limit + minimization | ❌ |
| I4 | Log memuat NIK/key | Log sanitization | ❌ (lihat [`observability_logging.md`](./observability_logging.md)) |
| I5 | `.env` terbaca di repo public | `.gitignore` + purge | ❌ Fase 0 |

### D — Denial of Service

| ID | Ancaman | Kontrol | Status |
|---|---|---|---|
| D1 | Flood endpoint `/panic` | Rate limit per device | ❌ |
| D2 | MQTT broker di-flood | Auth + per-client limit | 🟡 auth belum |
| D3 | Panic massal palsu saat haji | Anomali detection + throttle | ❌ (lihat `risk_mitigation_plan.md`) |
| D4 | DB exhaustion via query berat | Query timeout + index | 🟡 |

### E — Elevation of Privilege

| ID | Ancaman | Kontrol | Status |
|---|---|---|---|
| E1 | `jamaah` akses endpoint `/kbih/*` | RBAC enforcement di router | ❌ Fase 1 |
| E2 | "Backdoor" auth bypass | Audit & hapus backdoor | ❌ Fase 1 (kritis) |
| E3 | `kbih_admin` tenant A jadi super_admin | Verifikasi tenant_id dari JWT | ❌ Fase 1b |
| E4 | Service role dipakai di client | Jangan expose service_role ke browser/mobile | ❌ audit |

---

## 3. Attack Surface Mapping

| Surface | Eksposur | Risiko utama |
|---|---|---|
| `apps/web-admin` (publik) | Internet | I2, E1, D1 |
| `services/api-gateway` :8001 | Internet (target: via domain) | S1, S2, E1, E2, I2 |
| `services/iot-bridge` :8000 | Internet/edge | S1, T1, D1, D2 |
| Supabase Postgres | Tidak langsung (via service) | I1, I2 |
| MQTT broker | Jaringan lapangan | S1, D2 |
| Git repo | Kolaborator/public | I1, I5 |
| Mobile APK/IPA | Distribusi publik | reverse-engineering key (I) |

## 4. Prioritas Mitigasi

1. **Kritis & segera (Fase 0):** I1, I5, S3 → rotasi & purge secret.
2. **Kritis (Fase 1):** E2 (backdoor), E1/E3 (RBAC), I2 (RLS), S1 (device auth).
3. **Tinggi (Fase 2):** T1, D1, D2 → IoT hardening.
4. **Menengah (Fase 3-4):** T2, T3, R1, R2, I4 → logging, audit, sanitization.

## 5. Asumsi & Sisa Risiko

- **Asumsi:** Supabase Cloud aman (managed), komunikasi TLS.
- **Sisa risiko diterima:**
  - Serangan DDoS lapis jaringan (mitigasi: CDN/Vercel + upstream).
  - Device fisik disita & di-flash (mitigasi: hardware key, di luar scope MVP).
  - Insider KBIH menyalahgunakan akses (mitigasi: audit log, tapi tidak dicegah total).

## 6. Review Berkala

- Threat model di-review tiap rilis mayor atau saat ada insiden.
- Temuan baru dicatat di tabel §2 dengan status, lalu dipindahkan ke [`production_readiness_checklist.md`](./production_readiness_checklist.md).
- Pentest eksternal disarankan sebelum musim haji pertama go-live.

## 7. Referensi
- [`data_privacy_security.md`](./data_privacy_security.md) — sisi compliance (UU PDP, regulasi Arab Saudi).
- [`risk_mitigation_plan.md`](./risk_mitigation_plan.md) — skenario operasional/lapangan.
- `implementation_plan.md` — temuan asli review 2026-07-14.
