# Evaluasi Kesiapan Produksi & Rencana Eksekusi Perbaikan (Production Readiness Plan)

Dokumen ini berisi hasil review arsitektur dan *source code* komprehensif pada ekosistem **HajjTrack Ecosystem** (`web-admin`, `api-gateway`, `iot-bridge`, `mobile`, dan `database`).

Berdasarkan pengecekan, **sistem saat ini BELUM SIAP untuk Production (Masih berstatus Prototype/MVP)**. Ditemukan beberapa celah keamanan kritis (*critical security vulnerabilities*), *backdoor* otentikasi, *bypassed middleware*, serta kebijakan database (*RLS policy*) yang terlalu permisif.

---

## User Review Required

> [!CAUTION]
> **TEMUAN KEAMANAN KRITIS:**
> 1. **Secret Leak di Git History:** File `.env` yang berisi `SUPABASE_SERVICE_ROLE_KEY` ter-commit di repository. Key ini memberikan akses admin penuh tanpa pembatasan ke seluruh database Supabase.
> 2. **Authentication Backdoor:** `services/api-gateway/dependencies/auth.py` menerima token `"dummy_token"` yang mem-bypass seluruh sistem login.
> 3. **Unprotected Admin Dashboard:** `apps/web-admin/src/utils/supabase/middleware.ts` memiliki logika redirect yang di-comment (`// BYPASS SEMENTARA`), sehingga siapa saja bisa mengakses `/admin` tanpa login.
> 4. **Public Unauthenticated IoT Endpoints:** Endpoint `/api/v1/iot/panic` dan `/api/v1/iot/telemetry` di `iot-bridge` bersifat publik tanpa otentikasi.
> 5. **RLS Policy "Allow All Public":** Seluruh tabel PostgreSQL mengaktifkan Row Level Security tetapi menggunakan policy `USING (true)`, sehingga proteksi multi-tenant bernilai nol.

> [!IMPORTANT]
> Mohon tinjau rencana eksekusi perbaikan di bawah ini. Kami akan membagi eksekusi perbaikan ke dalam 4 Fase utama:
> - **Fase 0 (Emergency):** Cleaning secret & Git history
> - **Fase 1 (Core Security & Auth Guard):** Menutup backdoor, memperbaiki RLS, dan memasang Auth Middleware
> - **Fase 2 (Performance & IoT Scaling):** TLS/Auth MQTT & DB connection pooling
> - **Fase 3 (Deployment & Containerization):** Dockerization & CI/CD setup

---

## Open Questions

> [!QUESTION]
> 1. **Pembersihan Git History (Git Filter-Repo / BFG):** Apakah repositori ini digunakan bersama tim lain? Jika ya, melakukan *force push* setelah menghapus `.env` dari Git history memerlukan koordinasi dengan pengembang lain agar clone lokal mereka tidak mengalami konflik.
> 2. **Integrasi Broadcast Notification:** Fungsi `sendBroadcast` di `apps/web-admin/src/app/actions/incident.ts` saat ini hanya simulasi `setTimeout`. Apakah di tahap ini perlu diintegrasikan ke service WhatsApp/FCM Push Notification nyata atau cukup dibuatkan provider interface?
> 3. **Broker MQTT Production:** Untuk produksi, apakah Anda berencana menggunakan managed MQTT broker (seperti AWS IoT Core / EMQX Cloud) atau deploy Self-Hosted EMQX / Mosquitto dengan SSL cert di Docker?

---

## Proposed Changes

---

### Phase 0: Emergency (Secret Cleaning & Git Security)

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/.gitignore)
- Membuat file `.gitignore` root untuk mengabaikan seluruh `.env`, `.env.local`, `.env.production`, file log, dan artefak build.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/web-admin/.gitignore)
#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/services/api-gateway/.gitignore)
#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/services/iot-bridge/.gitignore)
- Menambahkan aturan ketat mengabaikan `.env` (bukan hanya `.env*.local`).
- Menghentikan tracking Git pada file `.env` yang sudah ter-commit via `git rm --cached`.
- Menyediakan file template `.env.example` yang aman di setiap sub-project.

---

### Phase 1: Core Security & Auth Enforcement

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/services/api-gateway/dependencies/auth.py)
- **Hapus Backdoor:** Menghapus pengecekan `if token == "dummy_token":`.
- **Sanitasi Error:** Mengubah pesan HTTP 401 exception dari `detail=f"Authentication error: {str(e)}"` menjadi error terstandarisasi untuk mencegah *log/stacktrace leakage*.
- **Tenant Validation:** Memastikan claims JWT memvalidasi `tenant_id` dan `role` user.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/services/api-gateway/main.py)
- **CORS Restriction:** Mengganti `allow_origins=["*"]` dengan variabel lingkungan `ALLOWED_ORIGINS` (domain Frontend Web Admin dan Mobile scheme).
- **Rate Limiting:** Menambahkan middleware `slowapi` untuk membatasi jumlah request per IP/token.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/services/iot-bridge/main.py)
- **Endpoint Protection:** Memasang skema otentikasi API Key / JWT Bearer pada endpoint `POST /api/v1/iot/panic` dan `POST /api/v1/iot/telemetry`.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/web-admin/src/utils/supabase/middleware.ts)
- **Aktifkan Auth Guard:** Mengaktifkan kembali baris redirect pada `middleware.ts` untuk memproteksi seluruh rute `/admin/*` jika pengguna belum terotentikasi.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/web-admin/src/app/actions/jamaah.ts)
#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/web-admin/src/app/actions/armada.ts)
#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/web-admin/src/app/actions/incident.ts)
#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/web-admin/src/app/actions/iot.ts)
- **Server-side Verification:** Menambahkan otentikasi server-side dan pengecekan role (`admin`/`kbih_admin`) sebelum mengeksekusi aksi CRUD.
- **FK / Identity Fix:** Menghentikan peretasan penyimpan nama di `emergency_contact_name` pada `addJamaah` dan menggantinya dengan alur pembuatan profil jamaah terikat `auth.users` yang sah.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/packages/database/schema.sql)
#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/packages/database/schema_part2.sql)
#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/packages/database/schema_part3.sql)
- **Ganti RLS Policies "Allow All Public":** Mengganti kebijakan `USING (true)` dengan kebijakan berbasis `tenant_id` dan `auth.uid()`.
  - Admin hanya bisa membaca/menulis data milik `tenant_id` pengelolanya.
  - Jamaah hanya bisa membaca/menulis data pribadinya sendiri (`jamaah_id = auth.uid()`).

---

### Phase 2: Performance, MQTT & Database Scaling

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/services/iot-bridge/mqtt_client.py)
- **MQTT Security:** Mengubah koneksi dari `test.mosquitto.org:1883` tanpa enkripsi menjadi broker pribadi dengan TLS/SSL (Port 8883) dan otentikasi `username`/`password`.
- **Batch Processing:** Menggunakan queue internal / memory buffer untuk menyimpan telemetry sebelum melakukan batch insert ke database.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/services/iot-bridge/database.py)
- **Connection Pooling:** Mengganti HTTP REST Supabase sederhana dengan `asyncpg` / `SQLAlchemy` connection pool langsung ke Postgres (via PgBouncer/Supabase Direct Connection) untuk menangani lonjakan data gelang IoT.

---

### Phase 3: Infrastructure, Containerization & Readiness

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/Dockerfile.api-gateway)
#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/Dockerfile.iot-bridge)
#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/Dockerfile.web-admin)
#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/docker-compose.yml)
- **Production Packaging:** Membuat multi-stage Docker build untuk aplikasi Next.js (production mode) dan Python FastAPI (dijalankan via Gunicorn / Uvicorn workers).
- **Orchestration:** Konfigurasi Docker Compose lengkap dengan healthcheck, environment file binding, dan restart policies.

---

## Verification Plan

### Automated Tests
- **Python Backend Unit/Integration Tests:**
  - Menjalankan `pytest` di `api-gateway` untuk memverifikasi request tanpa token ditolak (HTTP 401) dan token dummy ditolak.
  - Memverifikasi endpoint `/api/v1/iot/panic` menolak request tanpa credentials.
- **Web Admin Type & Linting Check:**
  - Menjalankan `npm run lint` dan `npx tsc --noEmit` di `apps/web-admin` untuk menjamin tidak ada kesalahan tipe data.

### Manual Verification
1. **Pengecekan Auth Middleware Web Admin:**
   - Buka browser tanpa cookie session -> navigasi ke `/admin` -> pastikan di-redirect secara otomatis ke `/auth/login`.
2. **Pengecekan Restriksi API Gateway:**
   - Kirim HTTP request dengan `Authorization: Bearer dummy_token` -> pastikan mendapat respons HTTP 401 Unauthorized.
3. **Pengecekan IoT Bridge Alert Security:**
   - Kirim POST request unauthenticated ke `/api/v1/iot/panic` -> pastikan request ditolak.
4. **Pengecekan Isolation RLS Tenant:**
   - Lakukan query ke database Supabase menggunakan user Tenant A -> pastikan data milik Tenant B tidak dapat dibaca.
