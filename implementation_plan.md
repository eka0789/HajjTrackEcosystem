# Evaluasi Kesiapan Produksi (Production Readiness Review)

Dokumen ini berisi hasil review arsitektur dan *source code* pada ketiga komponen utama HajjTrack Ecosystem (`web-admin`, `api-gateway`, dan `iot-bridge`).

Berdasarkan pengecekan, **sistem saat ini BELUM SIAP untuk Production (Masih berstatus Prototype/MVP)**. Ada beberapa celah keamanan (*security gaps*) dan praktik terbaik arsitektur yang sengaja diabaikan selama fase purwarupa agar pengembangan UI/UX bisa berjalan cepat.

> [!WARNING]
> **Update review 2026-07-14:** Ditemukan **satu celah kritis yang lebih mendesak dari semua temuan di bawah** dan belum tercatat di dokumen ini sebelumnya: **kredensial `SUPABASE_SERVICE_ROLE_KEY` ter-*commit* di Git history** (lihat bagian "Fase 0 — Darurat" di bawah). Perbaikan ini harus didahulukan sebelum semua item lain.

## User Review Required

> [!CAUTION]
> Terdapat "Backdoor" Autentikasi, *Endpoint* tanpa perlindungan, **RLS policy "Allow All Public"**, dan **secret key bocor di Git** yang harus ditutup sebelum aplikasi bisa dirilis ke publik. Membiarkannya akan memungkinkan peretas memanipulasi data jamaah, membaca seluruh database, atau mengirim sinyal darurat (Panic) palsu.

> [!IMPORTANT]
> Mohon baca temuan di bawah ini dan konfirmasi apakah Anda ingin saya mulai mengimplementasikan perbaikan-perbaikan tersebut satu per satu (dimulai dari **Fase 0 — Darurat** lalu perbaikan keamanan/Auth).

---

## Fase 0 — Darurat (Secret Leak, paling mendesak)

Temuan ini **belum ada di daftar sebelumnya** dan harus diselesaikan **pertama kali** sebelum semua item lain, karena setiap menit secret bocor di history = risiko makin besar.

### [ACTION] Rotasi & pembersihan kredensial Supabase dari Git

Bukti yang ditemukan saat review:
- File `.env` **ter-*commit* dan masih ter-*track*** oleh Git:
  - `services/api-gateway/.env` → berisi `SUPABASE_SERVICE_ROLE_KEY`
  - `services/iot-bridge/.env` → berisi `SUPABASE_SERVICE_ROLE_KEY`
  - `apps/web-admin/.env` → berisi `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `.gitignore` hanya meng-ignore `.env*.local`, **bukan `.env`** → file `.env` tetap masuk Git.
- Commit yang merekam kredensial: `373ca60` ("add Supabase connection credentials") dan `4f45033` ("Fix web-admin git tracking").
- `SUPABASE_SERVICE_ROLE_KEY` bersifat **full admin yang mem-*bypass* seluruh RLS** — siapa pun yang membacanya bisa baca/tulis seluruh data jamaah tanpa autentikasi.

**Dampak:** Jika repo pernah *public* atau ter-*leak*, penyerang punya akses penuh ke database produksi.

**Langkah perbaikan:**
1. **Rotasi** `service_role` key (dan `anon` key bila perlu) di Dashboard Supabase → Settings → API. Anggap key lama sudah *compromised*.
2. `git rm --cached` ketiga file `.env` agar berhenti di-*track*.
3. Tambahkan pola `.env` (tanpa wildcard `.local`) ke `.gitignore` root maupun per-subproject.
4. Buat `.env.example` (sudah ada sebagian di `iot-bridge`) untuk semua subproject sebagai template.
5. Opsional tapi disarankan: *purge* file `.env` dari history dengan `git filter-repo --invert-paths --path services/api-gateway/.env ...` lalu *force-push* (koordinasikan dengan tim, karena me-rewrite history).

---

## Proposed Changes (Perbaikan yang Dibutuhkan)

Berikut adalah daftar perbaikan yang harus dilakukan untuk setiap komponen agar mencapai standar *Production*:

### 1. API Gateway (`services/api-gateway`)

Komponen ini melayani permintaan dari aplikasi Mobile Jamaah. Saat ini memiliki celah kritis:

#### [MODIFY] `main.py`
- **CORS Terlalu Terbuka**: Saat ini `allow_origins=["*"]`. Di *production*, ini harus dibatasi hanya untuk domain Frontend kita dan aplikasi Mobile yang sah untuk mencegah serangan CSRF.
- **Rate Limiting**: Belum ada pembatasan jumlah *request*. Harus ditambahkan modul seperti `slowapi` agar server tidak mati jika terkena serangan DDoS atau lonjakan *traffic*.

#### [MODIFY] `dependencies/auth.py`
- **Backdoor Autentikasi**: Terdapat baris kode `if token == "dummy_token":` yang mem-bypass validasi JWT Supabase. Ini **sangat berbahaya** di *production* dan harus dihapus. Validasi token JWT harus diwajibkan secara ketat untuk seluruh *endpoint*.

---

### 2. IoT Bridge (`services/iot-bridge`)

Komponen ini menjembatani lalu lintas data dari gelang IoT (via MQTT) ke database.

#### [MODIFY] `main.py`
- **Endpoint Tanpa Autentikasi**: *Endpoint* HTTP seperti `/api/v1/iot/panic` saat ini bersifat *public*. Siapa pun yang mengetahui URL ini bisa mengirimkan `POST` request dan memicu "Panic Alert" palsu di sistem. Kita harus menambahkan pengaman `Depends(get_current_user)` atau menggunakan API Key khusus *hardware*.

#### [MODIFY] `mqtt_client.py`
- **Keamanan Broker MQTT**: Koneksi ke broker MQTT (Paho) belum dikonfigurasi dengan TLS/SSL (masih *plaintext*) dan belum menggunakan otentikasi *username/password* yang kuat. Data lokasi dan vital sign jamaah berpotensi bisa disadap (*sniffing*).
- **Kinerja Database (Connection Pooling)**: Pemrosesan data dari ribuan gelang IoT per detik tidak bisa langsung mengandalkan *REST API Supabase* biasa secara sinkronus. Kita perlu menggunakan mekanisme *batch insert* atau koneksi Postgres langsung (SQLAlchemy/asyncpg) dengan *Connection Pooling* (seperti PgBouncer).

---

### 3. Web Admin (`apps/web-admin`)

Dasbor pengelola yang dibangun dengan Next.js.

#### [NEW] Middleware Auth (`middleware.ts`)
- **Bypass Login**: Saat ini web admin bisa diakses langsung ke `/admin` tanpa *login* (seperti yang kita gunakan saat menguji tombol *Dashboard*). Untuk *production*, kita WAJIB mengimplementasikan `middleware.ts` bawaan Next.js untuk mengecek *session* kuki dari Supabase dan me-redirect *user* yang belum *login* ke halaman `/login`.

#### [MODIFY] Semua Server Actions (misal: `src/app/actions/jamaah.ts`)
- **Validasi Sisi Server**: Fungsi untuk menambah/menghapus data (CRUD) di *Server Actions* tidak mengecek apakah eksekutornya memiliki izin (Role 'admin'). Setiap *request* langsung diteruskan ke Supabase.
  > [!NOTE]
  > Koreksi dari review 2026-07-14: `src/utils/supabase/server.ts` sebenarnya memakai **`NEXT_PUBLIC_SUPABASE_ANON_KEY`** (bukan `service_role`). Artinya RLS *bisa* aktif — tetapi karena semua policy masih "Allow All Public" (lihat bagian Database), proteksi efektifnya **nol**. Jadi tetap wajib: (a) cek role admin di awal tiap *Server Action*, dan (b) ganti RLS policy ke tenant-scoped. Selain itu `addJamaah` saat ini menggunakan "prototype hack" menyimpan nama jamaah di kolom `emergency_contact_name` karena FK `public.users(id)→auth.users(id)` tidak bisa dipenuhi tanpa membuat *auth user* terlebih dahulu — perlu alur pembuatan *auth user* yang benar.

---

### 5. Database (`packages/database`)

Skema sudah mengaktifkan RLS di **semua** tabel, **tetapi policy-nya "Allow All Public"** sehingga proteksi efektifnya nol:

```sql
CREATE POLICY "Allow All Public" ON jamaah_profiles FOR ALL USING (true);
CREATE POLICY "Allow All Public" ON users           FOR ALL USING (true);
CREATE POLICY "Allow All Public" ON iot_devices     FOR ALL USING (true);
CREATE POLICY "Allow All Public" ON incidents       FOR ALL USING (true);
-- juga: checklist_items, jamaah_checklist, manasik_modules, manasik_progress,
--       documents, travel_updates, armada  (schema_part2.sql & schema_part3.sql)
```

#### [MODIFY] `schema.sql`, `schema_part2.sql`, `schema_part3.sql`
- **Ganti semua policy "Allow All Public"** dengan policy berbasis `tenant_id` (multi-tenancy). Contoh arah:
  - `users`: SELECT/UPDATE hanya untuk baris dengan `tenant_id = auth.jwt() ->> 'tenant_id'` (atau via join ke `users` pengguna yang sedang login).
  - `jamaah_profiles`, `iot_devices`, `incidents`, `armada`, dst.: policy `USING (tenant_id = <tenant pengguna>)` dengan `WITH CHECK` yang sama.
  - Tabel milik jamaah (`jamaah_checklist`, `manasik_progress`, `documents`): batasi ke `jamaah_id` milik pengguna yang login, atau `tenant_id`-nya untuk admin.
- **Enforce multi-tenancy**: saat ini mayoritas *query* (termasuk di *Server Actions*) tidak mem-*filter* `tenant_id`. RLS yang benar akan memaksa ini, tapi *application layer* juga harus konsisten menyertakan `tenant_id` agar tidak ada *cross-tenant data leak*.
- Catatan: `RLS` untuk tabel dengan aksi admin sebaiknya membedakan role (`admin` vs `jamaah`) via *custom claim* JWT atau tabel `users.role`.

---

### 4. Infrastruktur & Deployment

#### [NEW] `Dockerfile` & `docker-compose.yml`
- Sistem saat ini dijalankan menggunakan perintah `npm run dev` dan `uvicorn --reload`. Untuk *production*, aplikasi harus dibungkus dalam *container* (Docker) dan dijalankan dengan mode production (misal: `npm run build && npm run start` dan `gunicorn` untuk Python).

## Verification Plan

Jika Anda menyetujui rencana di atas, saya akan mengeksekusinya dalam beberapa tahap (Fase):
0. **Fase 0 — Darurat**: Rotasi key Supabase, hapus `.env` dari Git, perbaiki `.gitignore` (paling cepat & paling mendesak).
1. **Fase Security**: Menghapus *backdoor* `dummy_token`, memasang *Auth guard* di Web Admin (aktifkan *redirect* `/admin`) dan API Gateway, autentikasi di *endpoint* IoT, *restrict* CORS, ganti RLS policy "Allow All Public" menjadi tenant-scoped, dan cek role admin di seluruh *Server Action*.
2. **Fase Optimasi**: Mengubah koneksi IoT Bridge (MQTT TLS + auth, koneksi Postgres langsung/asyncpg + *connection pooling* + *batch insert*) agar mampu menahan beban ribuan pesan per detik.
3. **Fase Deployment**: Membuat `Dockerfile` & `docker-compose.yml` untuk seluruh layanan, mode produksi (`next start` & `gunicorn`), *healthcheck* DB/MQTT, dan CI.

---

## Catatan tambahan (temuan sekunder, 2026-07-14)

Beberapa item tidak kritis tetapi perlu dipertimbangkan sebelum rilis publik:
- **Error handling *leaky*:** `dependencies/auth.py` mengembalikan `detail=f"Authentication error: {str(e)}"` yang membocorkan detail internal ke respons. `database.py` (iot-bridge) *fallback* diam-diam ke `http://localhost:8000` / `"dummy"` jika env kosong — service seolah jalan tapi menulis ke DB salah.
- **Fitur *placeholder*:** `src/app/actions/incident.ts` → `sendBroadcast` hanya `setTimeout(1000)` (tidak benar-benar kirim SMS/push). `iot-bridge/seed_mobile_data.py` & `test_mqtt.py` adalah script simulasi.
- **Testing nyaris tidak ada:** tidak ada unit/integration test untuk router API, *Server Action*, atau Flutter; `apps/mobile/test` masih default kosong. Belum ada CI *lint/typecheck*.
- **Tidak ada *rate limiting* / DDoS protection** (sudah disebut di atas tetapi juga berlaku untuk IoT Bridge).
- **MQTT broker demo publik:** `test.mosquitto.org` tidak layak untuk produksi — perlu broker sendiri, TLS (port 8883), otentikasi, dan ACL per topik.
