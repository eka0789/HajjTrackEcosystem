# Production Readiness Checklist

Checklist pelacakan kesiapan produksi HajjTrack Ecosystem. Berasal dari temuan `implementation_plan.md` (Production Readiness Review) yang dipecah menjadi item yang dapat ditandai.

> **Status per 2026-07-14:** Sistem **BELUM SIAP** produksi (status: Prototype/MVP). Jalankan berurutan dari Fase 0.

Legenda: `[ ]` belum · `[~]` berjalan · `[x]` selesai.

---

## Fase 0 — Darurat (Secret Leak, PALING MENDESAK)

- [ ] Rotasi `SUPABASE_SERVICE_ROLE_KEY` di Dashboard Supabase → Settings → API (anggap key lama *compromised*).
- [ ] Rotasi `NEXT_PUBLIC_SUPABASE_ANON_KEY` bila repo pernah public.
- [ ] `git rm --cached` ketiga file `.env` (`services/api-gateway`, `services/iot-bridge`, `apps/web-admin`).
- [ ] Tambahkan pola `.env` (tanpa wildcard `.local`) ke `.gitignore` root & per-subproject.
- [ ] Buat `.env.example` untuk **semua** subproject (saat ini hanya `iot-bridge` yang punya).
- [ ] (Opsional, disarankan) Purge `.env` dari Git history via `git filter-repo --invert-paths --path ...` lalu force-push (koordinasi tim).
- [ ] Verifikasi tidak ada secret di history: `git log --all -p | grep -i "service_role"` bersih.

---

## Fase 1 — Autentikasi & Otorisasi

- [ ] Hapus/audit **"backdoor" autentikasi** pada endpoint sensitif.
- [ ] Pasang proteksi (dependency `get_current_user`) pada **semua** router `api-gateway` (`auth`, `jamaah`, `kbih`, `iot`).
- [ ] Validasi `role` (RBAC): `kbih_admin` untuk router `/kbih/*`, `jamaah` untuk `/jamaah/*`, dll.
- [ ] Enforce multi-tenant isolation: user hanya akses data `tenant_id` miliknya.
- [ ] Rate limiting pada endpoint `/api/v1/auth/login` & `/api/v1/iot/panic`.
- [ ] Audit `api-gateway` penggunaan `service_role` — ganti dengan anon + JWT user bila memungkinkan.

## Fase 1b — Row Level Security (RLS)

- [ ] Audit **semua** policy "Allow All Public" yang masih aktif.
- [ ] Aktifkan RLS pada **setiap** tabel (tenants, users, jamaah_profiles, incidents, devices, dst.).
- [ ] Tulis policy per-role: `using (tenant_id = auth.jwt() -> 'tenant_id')`.
- [ ] Test policy dengan akun non-admin (harus tidak bisa baca tenant lain).
- [ ] Dokumentasikan policy di [`database_schema.md`](./database_schema.md) §RLS.

---

## Fase 2 — IoT Bridge Hardening

- [ ] Validasi payload `/api/v1/iot/telemetry` & `/api/v1/iot/panic` (Pydantic ketat).
- [ ] Autentikasi device (device token / API key per gelang) sebelum terima telemetry.
- [ ] Anti-spoofing Panic Button: verifikasi signature device.
- [ ] Koneksi MQTT gunakan TLS + username/password (bukan anonymous).
- [ ] Reconnect & backoff strategy pada `mqtt_client.py`.
- [ ] Batasi ukuran payload & rate per device.

---

## Fase 3 — Web Admin Hardening

- [ ] Middleware Supabase SSR: cek session di **setiap** route server-side.
- [ ] Server Actions diproteksi (re-validate session sebelum mutasi).
- [ ] Hapus hardcoded dev keys/URL di source.
- [ ] CSP header & `next.config` security headers.
- [ ] Sanitasi input pada form broadcast & incident.

---

## Fase 4 — Observability & Operasional

- [ ] Logging terstruktur (JSON) di `api-gateway` & `iot-bridge`.
- [ ] Health check `/health` memeriksa ketergantungan (DB, MQTT), bukan hanya 200.
- [ ] Monitoring uptime + alerting (UptimeRobot / Better Stack).
- [ ] Error tracking (Sentry) untuk web-admin, api-gateway, mobile.
- [ ] Matriks metrik: latency API, pesan MQTT/detik, jumlah panic tertangani. Lihat [`observability_logging.md`](./observability_logging.md).

---

## Fase 5 — Deployment & Infrastruktur

- [ ] `Dockerfile` per service (api-gateway, iot-bridge).
- [ ] `docker-compose.yml` untuk local full-stack (opsional).
- [ ] CI pipeline: lint + test + build (GitHub Actions).
- [ ] Env vars produksi di-host (Vercel env / VPS `.env`), tidak di repo.
- [ ] HTTPS pada semua endpoint publik.
- [ ] Backup database Supabase terjadwal (PITR).
- [ ] Lihat [`deployment_guide.md`](./deployment_guide.md).

---

## Fase 6 — Testing & Quality

- [ ] Unit test `api-gateway` routers (pytest + httpx).
- [ ] Integration test IoT bridge (MQTT mock).
- [ ] Widget & integration test Flutter (`testing_strategy.md`).
- [ ] E2E web-admin (Playwright) untuk flow login → dashboard → incident.
- [ ] Coverage target: API ≥ 70%, critical path 100%.
- [ ] Lihat [`testing_strategy.md`](./testing_strategy.md).

---

## Fase 7 — Privacy & Compliance

- [ ] Audit alur data sesuai UU PDP & regulasi Arab Saudi (lihat [`data_privacy_security.md`](./data_privacy_security.md)).
- [ ] Data minimization: review field yang dikumpulkan.
- [ ] Right to be forgotten: mekanisme hapus data medis.
- [ ] Threat model review ([`security_threat_model.md`](./security_threat_model.md)).

---

## Tanda Tangan Rilis

Sebuah versi boleh diberi tag `production-ready` hanya jika **semua** item di atas `[x]` dan ditandatangani:

- [ ] Tech Lead: ___________ (tgl: ______)
- [ ] Security Reviewer: ___________ (tgl: ______)
- [ ] Product Owner: ___________ (tgl: ______)
