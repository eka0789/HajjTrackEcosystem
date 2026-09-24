# Changelog — HajjTrack Ecosystem

Riwayat versi & perubahan HajjTrack Ecosystem. Format [Keep a Changelog](https://keepachangelog.com/), semantik versioning per komponen.

> Catatan: repo belum memakai formal git tag per rilis. Tanggal diambil dari git history. Versi awal diturunkan dari `pubspec.yaml` (mobile) & `package.json` (web-admin).

---

## Konvensi Versi

- **Mobile:** `MAJOR.MINOR.PATCH+build` (lihat `apps/mobile/pubspec.yaml`).
- **Web Admin:** `package.json` version.
- **Backend (api-gateway, iot-bridge):** belum berversi formal — gunakan tanggal commit.

Kategori: `Added`, `Changed`, `Fixed`, `Security`, `Removed`, `Deprecated`.

---

## [Unreleased] / Prototype-MVP

### Added
- **Live Pilgrim Monitoring** (`/admin/monitoring`): pusat komando admin — peta interaktif Leaflet + marker clustering (cluster SOS menampilkan "🔴 N SOS"), marker per jamaah dengan avatar/inisial & status (🟢 online / 🟠 low battery / ⚫ offline / 🔴 SOS berdenyut + glow, z-index prioritas), daftar sisi jamaah, kartu ringkasan (Total/Online/Offline/Low Battery/SOS Active) dengan banner "🔴 SOS ACTIVE — N Jamaah", emergency toast yang tidak auto-dismiss + suara sekali-kali (tidak looping), panel detail SOS (acknowledge/resolve/call/navigate, durasi live), histori lokasi + playback rute, filter & pencarian yang dapat dikombinasikan, threshold koneksi configurable, kontrol layer peta/search/fullscreen, empty state, aksesibilitas (label di luar warna, keyboard nav, toggle Reduce Motion), responsive (desktop sidebar+map, tablet collapsible, mobile fullscreen + bottom sheet SOS).
- Migrasi `supabase/migrations/20260924150000_add_live_monitoring.sql`: kolom `acknowledged_at/by`, `resolved_by` pada `incidents` + partial index SOS aktif; tabel `audit_logs` immutable (policy SELECT/INSERT saja); Supabase Realtime publication untuk `location_history`, `iot_devices`, `incidents` (`REPLICA IDENTITY FULL` untuk UPDATE).
- API gateway `routers/monitoring.py` (`/api/v1/admin/monitoring`, lihat `api_reference.md` §2.6): snapshot live, statistik, detail jamaah, histori lokasi, daftar/acknowledge/resolve SOS — RBAC operator (`kbih_admin`/`petugas`/`super_admin`), isolasi tenant, audit `view_sos`/`acknowledge_sos`/`resolve_sos`, reset `is_panic` hanya untuk insiden wearable. 33 tes unit (suite penuh 91 tes, coverage 85%).
- Server action `apps/web-admin/src/app/actions/monitoring.ts` + hook `useLiveMonitoring` (batch update 350 ms, incremental per-event — tanpa refetch daftar penuh) + Web Audio bunyi SOS sekali putar.
- Dokumentasi engineering & operasional lengkap (development_setup, api_reference, database_schema, environment_variables, deployment_guide, testing_strategy, observability_logging, security_threat_model, user manuals, glossary, contributing).
- `production_readiness_checklist.md` (turunan dari review 2026-07-14).

### Security
- ⚠️ Terdeteksi: `SUPABASE_SERVICE_ROLE_KEY` ter-commit di Git history (`373ca60`, `4f45033`). Rotasi & purge tertunda (Fase 0).
- ⚠️ Terdeteksi: backdoor autentikasi & RLS "Allow All Public" di sebagian tabel.

---

## 2026-07-14

### Added
- MapPreview & AutoRefresh components di admin dashboard untuk real-time monitoring (`91cc5fb`).

## 2026-07-09

### Added
- Dashboard screen UI web-admin + jamaah API routing (`cbf22b6`).
- Inisialisasi mobile app + Tracker screen UI (`0b0c08d`).
- KBIH admin & jamaah API endpoints + integrasi Supabase auth (`1c5eead`).
- Dokumen bisnis: business_model_canvas, cost_benefit_analysis, field_operational_sop, risk_mitigation_plan, data_privacy_security.

## 2026-06-30 — 2026-07-07

### Added
- Naskah pitch 5 menit, panduan presentasi demo, penjelasan infrastruktur IoT, Q&A investor.
- PRD v2 (`HajjTrack_Ecosystem_PRD_v2.md`), system architecture, integration guide.

## 2026-06-27 — 2026-06-29

### Added
- Skema database awal (`packages/database/schema*.sql`, `seed.sql`).
- Migrasi awal Supabase (`supabase/migrations/20260627120000_initial_schema.sql`).
- Pitch script & readiness report.
- Struktur monorepo: `apps/mobile`, `apps/web-admin`, `services/api-gateway`, `services/iot-bridge`, `packages/*`, `supabase/`.

### Known Issues (carry-over)
- `.gitignore` hanya meng-ignore `.env*.local`, sehingga `.env` masuk Git.
- `.env.example` belum lengkap (hanya `iot-bridge`).

---

## Cara Update Changelog

1. Setiap PR yang mengubah behavior wajib menambah entri di `[Unreleased]`.
2. Saat rilis: pindahkan entri `[Unreleased]` ke section ber-tanggal/versi baru.
3. Tag git: `v<mobile-version>` (untuk mobile), `v<yyyy.mm.dd>-<component>` (untuk backend).
4. Untuk perbaikan keamanan, selalu gunakan kategori `Security` dan rujuk [`production_readiness_checklist.md`](./production_readiness_checklist.md).

## Referensi
- Git history: `git log --oneline`.
- Status produksi: `implementation_plan.md` & [`production_readiness_checklist.md`](./production_readiness_checklist.md).
