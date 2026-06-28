# HajjTrack Ecosystem 🕋

> **Zero Missing Pilgrims. Zero Manual Operations.**

HajjTrack adalah sistem operasi digital komprehensif (*Digital Operating System*) yang menghubungkan jamaah haji/umrah, keluarga, agen perjalanan (KBIH/Travel), dan sistem komando pusat dalam satu platform terpadu. Proyek ini dibangun sebagai bagian dari MVP untuk **GoodStarter x BPKH Digital Entrepreneurship Challenge 2026**.

## 🏗️ Struktur Arsitektur (Monorepo)

Ekosistem ini menggunakan arsitektur modular (monorepo) yang memisahkan aplikasi berdasarkan fungsinya:

### 1. Pilar 1: HajjTrack Core Platform (Aplikasi Mobile)
- **Lokasi:** `apps/mobile`
- **Stack:** Flutter (Dart)
- **Fungsi:** Aplikasi pendamping jamaah untuk mengelola _checklist_ persiapan, edukasi manasik digital, pemantauan jadwal, dan mengirimkan sinyal bahaya (SOS Panic Button).

### 2. Pilar 2: HajjCare-Link Safety Layer (IoT Bridge)
- **Lokasi:** `services/iot-bridge`
- **Stack:** Python (FastAPI, Paho-MQTT)
- **Fungsi:** Menjadi jembatan komunikasi antara sinyal _hardware_ gelang BLE/RFID atau HP jamaah menuju Command Center secara asinkronus _real-time_ menggunakan protokol MQTT.

### 3. Pilar 3: LogisHajj Command Center (Web Admin)
- **Lokasi:** `apps/web-admin`
- **Stack:** Next.js 14, Tailwind CSS, shadcn/ui, Supabase SSR
- **Fungsi:** Dasbor _enterprise-grade_ bagi staf KBIH untuk melacak jamaah yang terpisah dari rombongan, kondisi baterai gelang IoT jamaah, hingga merespons laporan insiden secara _real-time_.

### 4. API Gateway Pusat
- **Lokasi:** `services/api-gateway`
- **Stack:** Python (FastAPI, Supabase Client)
- **Fungsi:** Menghandle seluruh lalu lintas logika bisnis utama (data profil, riwayat perjalanan, pencatatan) ke _database_.

### 5. Skema Database Utama
- **Lokasi:** `packages/database`
- **Stack:** PostgreSQL (Supabase)
- **Fungsi:** Skrip relasi tabel (Schema & Seeder) tersentralisasi untuk pangkalan data KBIH secara *multi-tenant*.

---

## 🚀 Panduan Menjalankan Layanan (Lokal)

Untuk melakukan pengujian secara terpisah, Anda dapat masuk ke direktori masing-masing dan menjalankan perintah berikut:

### Menjalankan Web Admin (Command Center)
```bash
cd apps/web-admin
npm install
npm run dev
# Akses di: http://localhost:3000
```

### Menjalankan Mobile App (Jamaah)
```bash
cd apps/mobile
flutter run
```

### Menjalankan API Gateway Utama
```bash
cd services/api-gateway
pip install -r requirements.txt
uvicorn main:app --reload --port 8001
# Akses Docs di: http://localhost:8001/docs
```

### Menjalankan IoT Bridge
```bash
cd services/iot-bridge
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# Akses Docs di: http://localhost:8000/docs
```

## 🔒 Konfigurasi Tambahan (.env)
Pastikan Anda sudah mengonfigurasi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY` pada file `.env` di dalam `apps/web-admin` maupun `.env` di folder `services` dengan *Key* proyek Supabase aktif Anda agar seluruh data dapat terhubung dengan _Seeder_ MVP.
