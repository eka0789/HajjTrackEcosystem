# Evaluasi Kesiapan Produksi (Production Readiness Review)

Dokumen ini berisi hasil review arsitektur dan *source code* pada ketiga komponen utama HajjTrack Ecosystem (`web-admin`, `api-gateway`, dan `iot-bridge`).

Berdasarkan pengecekan, **sistem saat ini BELUM SIAP untuk Production (Masih berstatus Prototype/MVP)**. Ada beberapa celah keamanan (*security gaps*) dan praktik terbaik arsitektur yang sengaja diabaikan selama fase purwarupa agar pengembangan UI/UX bisa berjalan cepat.

## User Review Required

> [!CAUTION]
> Terdapat "Backdoor" Autentikasi dan *Endpoint* tanpa perlindungan yang harus ditutup sebelum aplikasi bisa dirilis ke publik. Membiarkannya akan memungkinkan peretas memanipulasi data jamaah atau mengirim sinyal darurat (Panic) palsu.

> [!IMPORTANT]
> Mohon baca temuan di bawah ini dan konfirmasi apakah Anda ingin saya mulai mengimplementasikan perbaikan-perbaikan tersebut satu per satu (dimulai dari perbaikan keamanan/Auth).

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
- **Validasi Sisi Server**: Fungsi untuk menambah/menghapus data (CRUD) di *Server Actions* tidak mengecek apakah eksekutornya memiliki izin (Role 'admin'). Saat ini, permintaan API apa pun akan langsung diteruskan ke Supabase menggunakan `service_role` (yang mem-bypass aturan keamanan RLS).

---

### 4. Infrastruktur & Deployment

#### [NEW] `Dockerfile` & `docker-compose.yml`
- Sistem saat ini dijalankan menggunakan perintah `npm run dev` dan `uvicorn --reload`. Untuk *production*, aplikasi harus dibungkus dalam *container* (Docker) dan dijalankan dengan mode production (misal: `npm run build && npm run start` dan `gunicorn` untuk Python).

## Verification Plan

Jika Anda menyetujui rencana di atas, saya akan mengeksekusinya dalam beberapa tahap (Fase):
1. **Fase Security**: Menghapus *backdoor*, memasang *Auth guard* di Web Admin dan API Gateway.
2. **Fase Optimasi**: Mengubah koneksi IoT Bridge agar mampu menahan beban ribuan pesan per detik.
3. **Fase Deployment**: Membuat `Dockerfile` untuk seluruh layanan.
