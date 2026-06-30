# HajjTrack Ecosystem — Product Requirements Document v2.0

> **CONFIDENTIAL**
>
> *Digital Operating System for Hajj & Umrah Operations*
>
> *Satu Platform Operasional Haji Modern: dari Persiapan, Perjalanan, Monitoring, hingga Keselamatan Jamaah*

| Field | Detail |
|---|---|
| **Versi** | 2.0.0 — Hybrid Strategy |
| **Tanggal** | Mei 2026 |
| **Program** | GoodStarter x BPKH Digital Entrepreneurship Challenge 2026 |
| **Tech Stack** | Flutter │ Next.js │ FastAPI │ PostgreSQL │ Redis │ MQTT │ Docker |
| **Positioning** | Digital OS for Hajj & Umrah — NOT just a jamaah app |
| **Status** | Submission Ready — MVP 3 Minggu |

---

## Daftar Isi

1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Analisis Pasar & Peluang Bisnis](#2-analisis-pasar--peluang-bisnis)
3. [Arsitektur Sistem & Technology Stack](#3-arsitektur-sistem--technology-stack)
4. [Database Schema (ERD)](#4-database-schema-erd)
5. [Spesifikasi Fitur Lengkap](#5-spesifikasi-fitur-lengkap)
6. [Spesifikasi API](#6-spesifikasi-api)
7. [Desain UI/UX](#7-desain-uiux)
8. [Roadmap Pengembangan](#8-roadmap-pengembangan)
9. [Non-Functional Requirements](#9-non-functional-requirements)
10. [Analisis Risiko & Mitigasi](#10-analisis-risiko--mitigasi)
11. [Strategi Pitch Kompetisi](#11-strategi-pitch-kompetisi)
- [Appendix](#appendix)

---

## 1. Ringkasan Eksekutif

### 1.1 Latar Belakang & Problem Statement

Indonesia adalah negara dengan jumlah jamaah haji terbesar di dunia. Lebih dari 240.000 jamaah berangkat setiap tahun dengan antrian aktif 5,3 juta orang dan masa tunggu 20–40 tahun di berbagai provinsi. Ekosistem umrah pun terus tumbuh dengan 2–3 juta jamaah per tahun. Namun, digitalisasi operasional haji dan umrah Indonesia masih jauh tertinggal.

**Lima masalah paling kritis yang belum terpecahkan:**

- Jamaah hilang atau terpisah dari rombongan — terutama lansia — masih menjadi insiden berulang setiap musim haji
- Keluarga di Indonesia tidak memiliki visibilitas real-time terhadap kondisi dan lokasi jamaah
- KBIH dan travel umrah masih mengelola ratusan jamaah via WhatsApp grup dan Excel — rawan error dan tidak skalabel
- Data jamaah tidak tersinkron antara KBIH, Kemenag, syarikah di Arab Saudi, dan posko petugas lapangan
- Tidak ada sistem emergency response terpadu yang menghubungkan jamaah, KBIH, dan petugas saat insiden terjadi

### 1.2 Kenapa Sekarang? (Why Now)

| Faktor | Keterangan | Dampak pada HajjTrack |
|---|---|---|
| Kemenhaj baru terbentuk 2025 | Kementerian Haji mandiri — butuh digital infrastructure baru | Direct B2G opportunity |
| Command Center Haji 2026 | Pemerintah investasi besar di command center digital | Integration point siap |
| Program Kawal Haji | Inisiatif pemerintah untuk monitoring jamaah real-time | Aligned direction |
| Open API Ecosystem | BPKH & Kemenag mulai buka ekosistem API | HajjTrack API-ready |
| Penetrasi smartphone 73% | Mayoritas jamaah sudah punya smartphone android | Adoption feasible |

### 1.3 Visi, Misi & Positioning

| Dimensi | Pernyataan |
|---|---|
| **Visi** | Menjadi digital operating system terpercaya untuk operasional haji dan umrah Indonesia yang mengurangi insiden jamaah hilang hingga nol dan memodernisasi koordinasi seluruh ekosistem. |
| **Misi** | Menghubungkan jamaah, keluarga, KBIH, petugas lapangan, dan Kemenhaj dalam satu platform terintegrasi yang cerdas, aman, dan scalable. |
| **Positioning** | Bukan sekadar aplikasi jamaah. HajjTrack adalah Digital OS untuk operasional haji — menggabungkan user platform, safety IoT layer, dan command center intelligence dalam satu ekosistem. |
| **Tagline** | *Zero Missing Pilgrims. Zero Manual Operations.* |

### 1.4 Strategi Hybrid — Tiga Pilar Produk

HajjTrack Ecosystem dibangun dari tiga pilar yang saling melengkapi dan terintegrasi dalam satu platform:

| Pilar | Nama Modul | Target Pengguna | Value Proposition |
|---|---|---|---|
| **Pilar 1** | HajjTrack Core Platform | Jamaah, Calon Jamaah, Keluarga | Persiapan terstruktur, manasik digital, family tracker real-time |
| **Pilar 2** | HajjCare-Link Safety Layer | Jamaah lansia, petugas lapangan, KBIH | Zero missing pilgrims melalui IoT BLE, panic button, heat monitoring |
| **Pilar 3** | LogisHajj Command Center | KBIH, travel umrah, petugas, syarikah | Operational intelligence: manifest, bus tracking, room allocation, incident reporting |

> **Catatan:** Fase 2 (tidak untuk MVP): Hajj-MicroSave (micro-savings fintech) — dijadikan roadmap panjang setelah traction terbukti karena membutuhkan compliance regulasi keuangan yang kompleks.

---

## 2. Analisis Pasar & Peluang Bisnis

### 2.1 Ukuran Pasar (TAM / SAM / SOM)

| Level | Segmen | Ukuran | Basis Kalkulasi |
|---|---|---|---|
| **TAM** | Seluruh ekosistem haji-umrah Indonesia | Rp 50 Triliun+/tahun | Total spend jamaah + KBIH + travel + supporting services |
| **SAM** | KBIH aktif + travel umrah + jamaah digital | Rp 5–8 Triliun/tahun | 3.000 KBIH + 1.500 travel + 10% jamaah digital-ready |
| **SOM** | Target 3 tahun pertama | Rp 15–50 Miliar/tahun | 500 KBIH/travel (SaaS) + 200.000 jamaah premium |

### 2.2 Analisis Kompetitor

| Kompetitor | Kelebihan | Kelemahan Kritis | Keunggulan HajjTrack |
|---|---|---|---|
| Aplikasi Haji Kemenag | Official, trusted brand | UX buruk, tidak realtime, fitur minimal, no B2B layer | Full ecosystem + IoT + operational intelligence |
| Siskohat Online | Data antrian resmi | Hanya cek porsi haji, tidak ada fitur operasional | Integrasi API Siskohat + full platform |
| SafeTrack / Pilgrim Tracker | Ada konsep tracking | Tidak ada di Indonesia, tidak ada command center | Lokal, terintegrasi ekosistem RI, multi-tenant |
| WhatsApp + Excel KBIH | Familiar, zero cost | Tidak skalabel, tidak terstruktur, no audit trail | Panel admin terpusat, broadcast, audit log |
| Aplikasi Manasik Umum | Konten manasik ada | Hanya konten, no tracking, no ops, no safety | Manasik + ops + safety dalam satu platform |

### 2.3 Model Bisnis

#### Revenue Streams

| Stream | Model | Target Segmen | Est. Harga |
|---|---|---|---|
| Jamaah Free | Freemium | Semua jamaah | Rp 0 — fitur dasar |
| Jamaah Premium | Subscription tahunan | Jamaah individual | Rp 99.000 – 149.000/tahun |
| KBIH Basic Plan | SaaS bulanan | KBIH < 200 jamaah | Rp 300.000 – 500.000/bulan |
| KBIH Pro Plan | SaaS bulanan | KBIH > 200 jamaah + HajjCare-Link | Rp 1.000.000 – 2.000.000/bulan |
| Enterprise / B2G | Custom annual contract | Kemenhaj, BPKH, Syarikah | Rp 50–500 juta/tahun |
| Hardware IoT (HajjCare) | Unit economics | KBIH Pro + Enterprise | Rp 150.000 – 350.000/gelang |

#### Proyeksi Revenue 3 Tahun

| Tahun | KBIH/Travel | Jamaah Aktif | Est. ARR |
|---|---|---|---|
| 2026 (MVP + Launch) | 50 KBIH | 10.000 jamaah | Rp 120 – 300 juta |
| 2027 (Growth) | 300 KBIH | 100.000 jamaah | Rp 1,5 – 3 miliar |
| 2028 (Scale) | 1.000 KBIH | 500.000 jamaah | Rp 8 – 20 miliar |

---

## 3. Arsitektur Sistem & Technology Stack

### 3.1 Technology Stack

| Layer | Teknologi | Justifikasi |
|---|---|---|
| Mobile App (Jamaah) | Flutter (Android + iOS) | Single codebase, performa native, familier tim |
| Web Admin (KBIH/Ops) | Next.js 14 App Router + Tailwind + shadcn/ui | SSR untuk SEO, dashboard ops kompleks, rapid dev |
| Backend API | FastAPI (Python) | Async, high performance, auto OpenAPI docs, AI-ready |
| Database Utama | PostgreSQL | Relational, multi-tenant RLS, JSON support, scalable |
| Cache & Session | Redis | Session management, rate limiting, realtime queue |
| IoT Messaging | MQTT (Mosquitto Broker) | Protocol standar IoT, low latency, low bandwidth |
| Realtime Web | WebSocket (FastAPI + Redis PubSub) | Family tracker, command center live updates |
| File Storage | MinIO / S3-compatible | Dokumen jamaah, foto, sertifikat — self-hosted atau cloud |
| Push Notification | Firebase Cloud Messaging (FCM) | Android + iOS cross-platform push notif |
| Email Transaksional | Resend + React Email | Reminder, verifikasi, laporan otomatis |
| Containerisasi | Docker + Docker Compose | Konsisten dev-prod, mudah deploy, siap Kubernetes |
| Deployment | VPS (awal) → Kubernetes (scale) | Cost-efficient MVP, future-proof scaling |
| Auth | JWT + Refresh Token + Role-Based | Stateless, multi-role, multi-tenant support |
| AI/ML (future) | Python scikit-learn / rule-based | Crowd prediction, anomaly detection, heat risk |

### 3.2 High-Level Architecture

Arsitektur HajjTrack menggunakan pendekatan **layered microservice-ready monolith** yang dapat di-split menjadi microservices saat traffic meningkat.

**Lima layer utama:**

- **Client Layer:** Flutter mobile app (jamaah) + Next.js web admin (KBIH, command center, super admin)
- **API Gateway Layer:** FastAPI dengan route grouping per domain — auth, jamaah, kbih, iot, analytics
- **Service Layer:** Business logic — tracking service, notification service, incident service, report service
- **Data Layer:** PostgreSQL (persistent) + Redis (cache/session/pubsub) + MinIO (files)
- **IoT Layer:** MQTT broker menerima data dari gelang BLE/RFID, diproses ke alerting engine

**Prinsip arsitektur yang diterapkan:**

- **Multi-tenant dari awal:** setiap KBIH/travel memiliki `tenant_id`, isolasi data via Row Level Security
- **API-first:** semua fitur tersedia via REST API dengan dokumentasi OpenAPI otomatis
- **Event-driven untuk IoT dan realtime:** MQTT → Redis PubSub → WebSocket ke client
- **Stateless backend:** session via JWT + Redis, memudahkan horizontal scaling

### 3.3 Role & Access Matrix

| Aksi / Fitur | Guest | Jamaah | Keluarga | KBIH Admin | Petugas | Super Admin |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| Lihat info publik & manasik dasar | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Dashboard & checklist persiapan | — | ✓ | — | — | — | ✓ |
| Upload dokumen pribadi | — | ✓ | — | — | — | ✓ |
| Family tracker (read-only via token) | — | — | ✓ | — | — | ✓ |
| Post update perjalanan | — | ✓ | — | ✓ | ✓ | ✓ |
| IoT gelang & panic button | — | ✓ | — | — | ✓ | ✓ |
| Panel manajemen jamaah | — | — | — | ✓ | — | ✓ |
| Broadcast notifikasi grup | — | — | — | ✓ | ✓ | ✓ |
| Command center & heatmap | — | — | — | — | ✓ | ✓ |
| Incident report & response | — | — | — | ✓ | ✓ | ✓ |
| Bus & manifest tracking | — | — | — | ✓ | ✓ | ✓ |
| Laporan & analitik | — | — | — | ✓ | ✓ | ✓ |
| Kelola seluruh tenant & sistem | — | — | — | — | — | ✓ |

---

## 4. Database Schema (ERD)

### 4.1 Prinsip Database Design

- Semua tabel menggunakan **UUID** sebagai primary key untuk menghindari enumerable ID
- **Multi-tenant via `tenant_id`** di setiap tabel operasional — KBIH/travel masing-masing terisolasi
- **Row Level Security (RLS)** PostgreSQL mengontrol akses per-role tanpa logika di aplikasi
- **Soft delete** via `deleted_at` timestamp — data tidak pernah benar-benar dihapus untuk audit trail
- **Audit columns:** `created_at`, `updated_at`, `created_by` di semua tabel kritis

### 4.2 Core Tables

#### `tenants` — Multi-tenant Root

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | Primary key tenant |
| nama | VARCHAR(255) | Nama KBIH / travel umrah |
| slug | VARCHAR(100) UNIQUE | Subdomain identifier (misal: kbih-al-hidayah) |
| jenis | ENUM | `kbih` │ `travel_umrah` │ `syarikah` │ `petugas` |
| izin_nomor | VARCHAR(100) | Nomor izin resmi Kemenag |
| subscription_plan | ENUM | `free` │ `basic` │ `pro` │ `enterprise` |
| subscription_until | TIMESTAMPTZ | Masa berlaku langganan |
| is_verified | BOOLEAN DEFAULT false | Sudah diverifikasi admin HajjTrack |
| settings | JSONB | Konfigurasi per-tenant (fitur aktif, branding, dll) |
| created_at | TIMESTAMPTZ | Waktu registrasi tenant |

#### `users` — Akun Pengguna

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | Primary key, link ke auth system |
| tenant_id | UUID FK | Tenant pemilik (null untuk jamaah independent) |
| email | VARCHAR(255) UNIQUE | Email login |
| full_name | VARCHAR(255) | Nama lengkap |
| phone | VARCHAR(20) | Nomor WhatsApp |
| role | ENUM | `jamaah` │ `keluarga` │ `kbih_admin` │ `petugas` │ `super_admin` |
| avatar_url | TEXT | URL foto profil |
| is_active | BOOLEAN DEFAULT true | Status akun aktif |
| last_login_at | TIMESTAMPTZ | Waktu login terakhir |
| created_at | TIMESTAMPTZ | Waktu registrasi |

#### `jamaah_profiles` — Profil Detail Jamaah

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | Primary key |
| user_id | UUID FK | Referensi ke users.id |
| tenant_id | UUID FK | KBIH/travel yang mengelola (nullable) |
| nik | VARCHAR(16) | NIK terenkripsi |
| nomor_porsi | VARCHAR(20) | Nomor porsi haji Kemenag |
| tahun_estimasi | INTEGER | Estimasi tahun keberangkatan |
| jenis_ibadah | ENUM | `haji` │ `umrah` │ `haji_plus` |
| provinsi | VARCHAR(100) | Provinsi asal jamaah |
| tanggal_lahir | DATE | Tanggal lahir (untuk identifikasi lansia 60+) |
| kondisi_kesehatan | TEXT | Catatan kondisi kesehatan khusus |
| status_perjalanan | ENUM | `persiapan` │ `siap_berangkat` │ `dalam_perjalanan` │ `pulang` |
| group_id | UUID FK | Rombongan/kloter keberangkatan |
| share_token | VARCHAR(64) UNIQUE | Token untuk family tracker (64 char random) |
| share_enabled | BOOLEAN DEFAULT true | Toggle family tracker |
| ble_device_id | VARCHAR(64) | ID gelang BLE/RFID HajjCare (nullable) |
| emergency_contact_name | VARCHAR(255) | Nama kontak darurat |
| emergency_contact_phone | VARCHAR(20) | HP kontak darurat |

#### `iot_devices` — Gelang BLE/RFID HajjCare-Link

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | Primary key |
| device_mac | VARCHAR(64) UNIQUE | MAC address gelang BLE |
| jamaah_id | UUID FK | Jamaah pemakai gelang |
| tenant_id | UUID FK | KBIH pengelola |
| battery_level | INTEGER | Level baterai 0-100 (%) |
| last_seen_at | TIMESTAMPTZ | Waktu terakhir sinyal diterima |
| last_location_name | VARCHAR(255) | Nama lokasi terakhir (Masjidil Haram, Mina, dll) |
| last_lat | DECIMAL(10,8) | Koordinat latitude terakhir |
| last_lng | DECIMAL(11,8) | Koordinat longitude terakhir |
| temperature_celsius | DECIMAL(4,1) | Suhu lingkungan terakhir terbaca |
| is_panic | BOOLEAN DEFAULT false | Status panic button aktif |
| status | ENUM | `aktif` │ `offline` │ `lost` │ `tidak_aktif` |

#### `travel_updates` — Update Perjalanan

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | Primary key |
| jamaah_id | UUID FK | Jamaah subjek update (nullable jika update grup) |
| group_id | UUID FK | Update untuk seluruh rombongan (nullable) |
| tenant_id | UUID FK | KBIH/petugas yang post |
| posted_by | UUID FK | User yang mem-post (refs users.id) |
| jenis | ENUM | `kabar` │ `lokasi` │ `jadwal` │ `darurat` │ `ibadah` |
| judul | VARCHAR(255) | Judul update |
| konten | TEXT | Isi update (max 2000 char) |
| lokasi_nama | VARCHAR(255) | Nama lokasi: Masjidil Haram, Mina, Arafah, dll |
| foto_urls | TEXT[] | Array URL foto di storage |
| is_public | BOOLEAN DEFAULT true | Terlihat di family tracker |
| created_at | TIMESTAMPTZ | Waktu post |

#### `incidents` — Insiden & Emergency Response

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | Primary key |
| jamaah_id | UUID FK | Jamaah terlibat |
| tenant_id | UUID FK | Tenant pelapor |
| reported_by | UUID FK | User pelapor |
| jenis | ENUM | `hilang` │ `sakit` │ `kecelakaan` │ `panic` │ `panas_ekstrem` │ `lainnya` |
| status | ENUM | `open` │ `in_progress` │ `resolved` │ `false_alarm` |
| deskripsi | TEXT | Deskripsi insiden |
| lokasi_nama | VARCHAR(255) | Lokasi kejadian |
| lokasi_lat | DECIMAL(10,8) | Koordinat lokasi insiden |
| lokasi_lng | DECIMAL(11,8) | Koordinat lokasi insiden |
| resolved_at | TIMESTAMPTZ | Waktu selesai ditangani |
| resolved_notes | TEXT | Catatan penanganan |
| created_at | TIMESTAMPTZ | Waktu laporan masuk |

#### `logis_buses` — Armada Bus & Tracking

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | Primary key |
| tenant_id | UUID FK | KBIH/travel pengelola |
| nomor_plat | VARCHAR(20) | Nomor plat bus |
| nama_bus | VARCHAR(100) | Nama/label bus (Bus A, Bus Makkah 1, dll) |
| kapasitas | INTEGER | Kapasitas penumpang |
| driver_name | VARCHAR(255) | Nama supir |
| driver_phone | VARCHAR(20) | HP supir |
| gps_device_id | VARCHAR(64) | ID GPS tracker bus |
| last_lat | DECIMAL(10,8) | Posisi terakhir |
| last_lng | DECIMAL(11,8) | Posisi terakhir |
| last_location_at | TIMESTAMPTZ | Waktu update posisi terakhir |
| status | ENUM | `standby` │ `berjalan` │ `tiba` │ `maintenance` |

#### Tabel Tambahan (Summary)

| Nama Tabel | Fungsi Utama |
|---|---|
| groups | Rombongan/kloter jamaah dalam satu tenant — bus, hotel, tanggal |
| checklist_items | Master daftar checklist persiapan (dokumen, kesehatan, perlengkapan) |
| jamaah_checklist | Progress checklist per jamaah — status, catatan, bukti upload |
| manasik_modules | Konten modul manasik: teks, video, quiz, urutan |
| manasik_progress | Progress jamaah per modul manasik + nilai quiz |
| documents | Dokumen jamaah: paspor, visa, vaksin — private storage |
| notifications | Log notifikasi yang dikirim ke jamaah/admin |
| broadcast_messages | Pesan broadcast dari KBIH ke jamaah grup |
| manasik_quiz | Soal dan jawaban quiz per modul manasik |
| room_allocations | Alokasi kamar hotel per jamaah saat di tanah suci |
| meal_distributions | Tracking distribusi konsumsi / katering jamaah |
| audit_logs | Log semua aksi sensitif untuk compliance & keamanan |

---

## 5. Spesifikasi Fitur Lengkap

### 5.1 Pilar 1 — HajjTrack Core Platform

#### Modul A: Autentikasi & Onboarding

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| A-01 | Registrasi Email + Verifikasi | Daftar via email, verifikasi OTP 6 digit, set password | **P0** |
| A-02 | Login Google OAuth | One-tap login via Google account | **P0** |
| A-03 | Onboarding Role Selection | Pilih peran: Jamaah Mandiri atau Bergabung ke KBIH | **P0** |
| A-04 | Profile Setup Wizard | Step-by-step isi data: nama, NIK, nomor porsi, jenis ibadah, asal, tanggal lahir, kontak darurat | **P0** |
| A-05 | KBIH Registration Flow | Alur terpisah untuk KBIH: upload SK izin, data kontak, pilih plan | **P1** |
| A-06 | Forgot Password | Reset via email link dengan token expire 1 jam | **P0** |
| A-07 | Biometric Login | Fingerprint/FaceID login untuk akses cepat di Flutter app | **P2** |

#### Modul B: Dashboard Jamaah

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| B-01 | Readiness Score | Skor kesiapan 0-100% berdasarkan checklist + manasik + dokumen yang diselesaikan | **P0** |
| B-02 | Estimasi Keberangkatan | Kalkulasi estimasi tahun berangkat berdasarkan nomor porsi + data kuota provinsi terkini | **P0** |
| B-03 | Countdown Timer | Hitung mundur ke estimasi keberangkatan atau tanggal umrah yang ditetapkan | **P1** |
| B-04 | Quick Stats Widget | Ringkasan: X/Y checklist, X modul manasik, X dokumen uploaded, X hari tersisa | **P0** |
| B-05 | Notifikasi Panel | Notifikasi terurut: dokumen hampir expired, update KBIH, reminder manasik, alert IoT | **P0** |
| B-06 | Activity Timeline | Feed aktivitas terbaru: update checklist, modul selesai, pesan KBIH, update perjalanan | **P1** |
| B-07 | Status Perjalanan Banner | Banner khusus saat status `dalam_perjalanan`: menampilkan itinerary hari ini + tombol panic | **P0** |

#### Modul C: Checklist Persiapan

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| C-01 | Master Checklist | 50+ item terstruktur: Dokumen (paspor, visa, buku kesehatan), Kesehatan (vaksin meningitis, PCR), Perlengkapan (ihram, sandal, tasbihat), Keuangan (mata uang, BPIH lunas) | **P0** |
| C-02 | Status 3-Tingkat | Setiap item: Belum Dimulai / Sedang Diproses / Selesai | **P0** |
| C-03 | Upload Bukti | Foto/scan sebagai bukti penyelesaian — disimpan ke private storage | **P1** |
| C-04 | Catatan Pribadi | Tambah catatan kontekstual per item checklist | **P1** |
| C-05 | Filter & Kategori | Filter berdasarkan kategori atau status belum selesai saja | **P1** |
| C-06 | Progress Bar Visual | Bar progress per kategori dan bar keseluruhan di header | **P0** |
| C-07 | Auto Reminder | Email reminder otomatis H-90, H-30, H-7 untuk item yang belum selesai | **P2** |
| C-08 | Custom Item | KBIH dapat menambahkan item checklist spesifik untuk jamaah mereka | **P2** |

#### Modul D: Manasik Digital

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| D-01 | Kurikulum Terstruktur | 15+ modul: Niat & Ihram, Tawaf, Sa'i, Wukuf Arafah, Mabit Muzdalifah, Mabit Mina, Jumrah, Tahallul, Tawaf Wada', Ziarah Madinah, dll | **P0** |
| D-02 | Konten Rich Media | Setiap modul: teks panduan, hadist, doa, ilustrasi diagram tindakan ibadah | **P0** |
| D-03 | Video Tutorial Embed | Embed video YouTube/Vimeo untuk visualisasi tata cara ibadah | **P1** |
| D-04 | Quiz Interaktif | 5-10 soal pilihan ganda + benar/salah per modul, langsung nilai keluar | **P1** |
| D-05 | Progress Tracking | Tandai modul selesai, simpan skor quiz, lihat persentase keseluruhan | **P0** |
| D-06 | Sertifikat Digital | Generate PDF sertifikat manasik saat semua modul selesai + nilai min. 70% | **P2** |
| D-07 | Doa & Dzikir | Koleksi doa ibadah haji/umrah + dzikir dengan transliterasi dan terjemahan Indonesia | **P1** |
| D-08 | Panduan Lokasi Suci | Deskripsi dan signifikansi: Masjidil Haram, Ka'bah, Shafa-Marwa, Arafah, Mina, Raudhah | **P1** |
| D-09 | Offline Mode | Cache materi yang sudah dibuka untuk akses offline via PWA Service Worker | **P3** |

#### Modul E: Family Tracker

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| E-01 | Generate Share Link | Jamaah generate URL unik dengan token 64-char untuk dibagikan ke keluarga — tanpa perlu login | **P0** |
| E-02 | Family Dashboard | Halaman publik (auth via token) menampilkan: foto jamaah, status perjalanan, update terakhir, itinerary hari ini | **P0** |
| E-03 | Realtime Updates | Keluarga menerima update baru secara langsung via WebSocket — tidak perlu refresh | **P0** |
| E-04 | Update Feed | Timeline update dari jamaah/KBIH: lokasi, kabar, foto, jadwal ibadah hari ini | **P0** |
| E-05 | Status Gelang IoT | Jika jamaah pakai gelang HajjCare: tampilkan last seen location + status baterai | **P1** |
| E-06 | SOS Alert Visible | Jika panic button aktif: banner merah mencolok + kontak darurat yang perlu dihubungi | **P1** |
| E-07 | Revoke & Regenerate | Jamaah bisa nonaktifkan sharing atau regenerate token kapan saja | **P0** |
| E-08 | WhatsApp Share | Tombol share link langsung ke WhatsApp dengan pesan template | **P1** |

#### Modul F: Manajemen Dokumen

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| F-01 | Upload Multi-Format | Upload JPG, PNG, PDF untuk: paspor, visa, sertifikat vaksin, tiket pesawat, buku nikah, akte lahir | **P0** |
| F-02 | Private Storage | Semua dokumen di private bucket — hanya accessible via signed URL expire 1 jam | **P0** |
| F-03 | Preview Inline | Preview gambar dan PDF langsung di browser tanpa download | **P1** |
| F-04 | Expiry Alert | Notifikasi email + push H-90 dan H-30 sebelum paspor/visa kadaluarsa | **P1** |
| F-05 | Share ke KBIH | Toggle izin KBIH untuk melihat dokumen tertentu untuk keperluan verifikasi | **P2** |
| F-06 | OCR Auto-fill | Ekstrak otomatis nomor paspor dan tanggal berlaku saat upload foto paspor | **P3** |

---

### 5.2 Pilar 2 — HajjCare-Link Safety Layer

HajjCare-Link adalah lapisan keamanan IoT yang menjadi pembeda paling kuat HajjTrack Ecosystem. Gelang BLE/RFID memungkinkan tracking real-time dan respons cepat terhadap insiden jamaah.

#### Modul G: IoT Device Management

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| G-01 | Pair Gelang | Admin KBIH pair gelang BLE/RFID ke profil jamaah via QR code atau manual MAC input | **P0** |
| G-02 | Device Dashboard | Grid status semua gelang aktif: online/offline, baterai, last seen, lokasi terakhir | **P0** |
| G-03 | Battery Alert | Alert ke admin saat baterai gelang jamaah < 20% | **P1** |
| G-04 | Offline Alert | Notifikasi ke petugas jika gelang tidak terdeteksi > 30 menit (konfigurasi) | **P0** |
| G-05 | Bulk Register | Import daftar device dari CSV untuk registrasi massal sebelum keberangkatan | **P2** |
| G-06 | Device History | Log sinyal per gelang: timestamp, lokasi, battery level — simpan 30 hari | **P1** |

#### Modul H: Panic Button & Emergency

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| H-01 | Panic Button Hardware | Tekan 3 detik pada gelang untuk trigger panic — mencegah false alarm | **P0** |
| H-02 | SOS di Aplikasi | Tombol SOS merah di home screen Flutter app — konfirmasi 5 detik sebelum kirim | **P0** |
| H-03 | Instant Alert | Saat panic aktif: push notif ke petugas, admin KBIH, dan kontak darurat simultan | **P0** |
| H-04 | Incident Ticket Auto-Create | Sistem otomatis buat incident ticket dengan data jamaah, lokasi, timestamp | **P0** |
| H-05 | Response Tracking | Petugas klaim incident, update status, catatan penanganan, selesaikan | **P1** |
| H-06 | False Alarm Cancel | Jamaah bisa cancel alarm dalam 60 detik pertama jika tidak sengaja | **P1** |
| H-07 | Post-Incident Report | Auto-generate PDF laporan insiden setelah resolved untuk arsip KBIH | **P2** |

#### Modul I: Heat Risk & Lansia Monitoring

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| I-01 | Heat Index Monitoring | Gelang baca suhu lingkungan, alert ke petugas jika > 45°C (threshold konfigurasi) | **P1** |
| I-02 | Lansia Flag | Jamaah usia > 60 tahun otomatis diberi flag `lansia` dengan prioritas monitoring lebih tinggi | **P0** |
| I-03 | Lansia Heatmap | Command center tampilkan heatmap kepadatan jamaah lansia di berbagai titik lokasi | **P2** |
| I-04 | Inactivity Alert | Alert jika gelang lansia tidak menunjukkan pergerakan > 2 jam pada waktu aktivitas | **P2** |
| I-05 | Kondisi Kesehatan Tag | KBIH bisa tag jamaah: `diabetes`, `hipertensi`, `jantung` — informasi untuk petugas medis | **P1** |

---

### 5.3 Pilar 3 — LogisHajj Command Center

LogisHajj adalah lapisan B2B/B2G SaaS yang menjadikan HajjTrack sebagai enterprise-grade platform, bukan sekadar consumer app. Ini yang membuka revenue stream terbesar.

#### Modul J: Manajemen Jamaah & Rombongan

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| J-01 | Dashboard Overview | Stat utama: total jamaah, progress kesiapan rata-rata, alert pending, jadwal terdekat, bus status | **P0** |
| J-02 | Daftar Jamaah | Tabel jamaah dengan filter: status, rombongan, progress, tanggal berangkat — search real-time | **P0** |
| J-03 | Detail Jamaah | View lengkap per jamaah: profil, checklist, manasik, dokumen, IoT status, riwayat update | **P0** |
| J-04 | Buat Rombongan/Kloter | Buat grup keberangkatan, assign jamaah, set jadwal, hotel, bus | **P0** |
| J-05 | Bulk Operations | Select multiple jamaah → assign ke rombongan / kirim notif / export CSV sekaligus | **P1** |
| J-06 | Import Jamaah CSV | Upload CSV data jamaah untuk registrasi massal (template tersedia) | **P1** |
| J-07 | QR Manifest | Generate QR code manifest per rombongan untuk absensi di bus / pesawat / hotel | **P1** |

#### Modul K: Bus & Logistik Tracking

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| K-01 | Armada Bus | Register bus: nomor plat, kapasitas, sopir, GPS device ID | **P1** |
| K-02 | Live Bus Map | Peta real-time posisi semua bus armada (GPS tracker terintegrasi via MQTT) | **P1** |
| K-03 | Assign Jamaah ke Bus | Drag-and-drop atau assign batch jamaah ke bus tertentu | **P1** |
| K-04 | Absensi Bus QR | Jamaah scan QR saat naik bus — otomatis update manifest dan alert jika ada yang tidak hadir | **P1** |
| K-05 | ETA & Route | Estimasi tiba di tujuan berdasarkan posisi GPS saat ini | **P2** |
| K-06 | SLA Monitoring | Alert jika bus terlambat > threshold dari jadwal yang ditetapkan | **P2** |

#### Modul L: Komunikasi & Notifikasi

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| L-01 | Broadcast Pesan | Kirim pesan teks ke semua jamaah / rombongan tertentu via push notif + in-app | **P0** |
| L-02 | Targeted Message | Kirim pesan ke jamaah spesifik (berdasarkan nama, rombongan, status, kondisi) | **P1** |
| L-03 | Template Pesan | Library template pesan siap pakai: pemberitahuan jadwal, info hotel, reminder manasik, dll | **P1** |
| L-04 | Message History | Log semua pesan yang dikirim + status delivered/read per penerima | **P2** |
| L-05 | Scheduled Broadcast | Jadwalkan pesan untuk dikirim pada waktu tertentu (misal: H-1 keberangkatan) | **P2** |

#### Modul M: Operasional Lapangan

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| M-01 | Room Allocation | Assign jamaah ke kamar hotel: input nomor kamar, kapasitas, lokasi hotel | **P1** |
| M-02 | Meal Distribution | Checklist distribusi konsumsi per sesi makan — petugas centang jamaah yang sudah menerima | **P2** |
| M-03 | Incident Reporting | Form laporan insiden lapangan: jenis, deskripsi, lokasi, foto, action taken | **P0** |
| M-04 | Incident Queue | Dashboard antrian insiden terbuka — prioritas berdasarkan jenis (panic > sakit > lainnya) | **P0** |
| M-05 | Post Update Massal | KBIH post update perjalanan ke semua jamaah sekaligus (tampil di family tracker) | **P0** |
| M-06 | Audit Log | Log seluruh aksi admin: siapa melakukan apa, kapan — tidak bisa dihapus | **P1** |

#### Modul N: Laporan & Analitik

| ID | Fitur | Deskripsi Detail | Pri |
|---|---|---|---|
| N-01 | Laporan Kesiapan Jamaah | Grafik distribusi readiness score jamaah — identifikasi yang perlu perhatian ekstra | **P1** |
| N-02 | Laporan Insiden | Rekap insiden per periode: jenis, penanganan, waktu resolusi rata-rata | **P1** |
| N-03 | Demografi Jamaah | Chart: distribusi usia, provinsi asal, jenis ibadah, status pernikahan | **P2** |
| N-04 | Export Excel/PDF | Export semua laporan ke Excel atau PDF dengan branding KBIH | **P2** |
| N-05 | Heatmap Aktivitas IoT | Visual kepadatan posisi jamaah bergelang di zona-zona tertentu (Map overlay) | **P2** |
| N-06 | AI Summary (future) | Ringkasan cerdas kondisi jamaah + rekomendasi tindakan — rule-based dulu | **P3** |

---

## 6. Spesifikasi API

### 6.1 Prinsip API Design

- RESTful dengan resource-based URL: `/api/v1/{resource}/{id}/{sub-resource}`
- Semua endpoint return JSON dengan format standar: `{ success, data, error, meta }`
- Autentikasi via **Bearer JWT Token** di Authorization header
- Versioning via URL path (`/api/v1/`) untuk backward compatibility
- Pagination standar: `?page=1&limit=20` dengan meta `{total, page, total_pages}`
- Rate limiting: 100 req/menit per user, 1000 req/menit per tenant (Redis counter)
- Auto-generated OpenAPI/Swagger docs via FastAPI di `/api/v1/docs`

### 6.2 Auth Endpoints

| Method | Endpoint | Deskripsi | Auth |
|---|---|---|---|
| POST | `/api/v1/auth/register` | Registrasi akun baru — email, password, role | Public |
| POST | `/api/v1/auth/login` | Login — return access_token + refresh_token | Public |
| POST | `/api/v1/auth/refresh` | Refresh access token menggunakan refresh token | Refresh Token |
| POST | `/api/v1/auth/logout` | Invalidate refresh token | Required |
| POST | `/api/v1/auth/forgot-password` | Kirim email reset password | Public |
| POST | `/api/v1/auth/reset-password` | Reset password dengan token dari email | Token |
| GET | `/api/v1/auth/me` | Get profil user yang sedang login | Required |
| PATCH | `/api/v1/auth/me` | Update profil user | Required |

### 6.3 Jamaah Endpoints

| Method | Endpoint | Deskripsi | Auth |
|---|---|---|---|
| GET | `/api/v1/jamaah/dashboard` | Readiness score, stats, estimasi keberangkatan, notifikasi | Jamaah |
| GET | `/api/v1/jamaah/checklist` | Daftar checklist + status jamaah | Jamaah |
| PATCH | `/api/v1/jamaah/checklist/:item_id` | Update status & catatan item checklist | Jamaah |
| POST | `/api/v1/jamaah/checklist/:item_id/upload` | Upload bukti item checklist | Jamaah |
| GET | `/api/v1/jamaah/manasik` | Daftar modul manasik + progress jamaah | Jamaah |
| GET | `/api/v1/jamaah/manasik/:module_id` | Detail konten satu modul manasik | Jamaah |
| POST | `/api/v1/jamaah/manasik/:module_id/complete` | Tandai selesai + submit skor quiz | Jamaah |
| GET | `/api/v1/jamaah/documents` | Daftar dokumen jamaah | Jamaah |
| POST | `/api/v1/jamaah/documents` | Upload dokumen baru | Jamaah |
| DELETE | `/api/v1/jamaah/documents/:doc_id` | Hapus dokumen | Jamaah |
| GET | `/api/v1/jamaah/updates` | Feed update perjalanan jamaah ini | Jamaah |
| POST | `/api/v1/jamaah/updates` | Post update status/lokasi/kabar | Jamaah |

### 6.4 Family Tracker Endpoints

| Method | Endpoint | Deskripsi | Auth |
|---|---|---|---|
| GET | `/api/v1/tracker/:token` | Get profil + status jamaah by share token | Token Only |
| GET | `/api/v1/tracker/:token/updates` | Paginated update feed jamaah | Token Only |
| WS | `/ws/tracker/:token` | WebSocket channel untuk update real-time | Token Only |
| POST | `/api/v1/jamaah/tracker/toggle` | Aktifkan/nonaktifkan family tracking | Jamaah |
| POST | `/api/v1/jamaah/tracker/regenerate` | Regenerate share token (invalidate lama) | Jamaah |

### 6.5 IoT / HajjCare-Link Endpoints

| Method | Endpoint | Deskripsi | Auth |
|---|---|---|---|
| POST | `/api/v1/iot/telemetry` | Terima data dari gelang via MQTT bridge (internal) | Device Token |
| GET | `/api/v1/iot/devices` | Daftar semua gelang aktif dalam tenant | KBIH Admin |
| POST | `/api/v1/iot/devices` | Register gelang baru ke jamaah | KBIH Admin |
| GET | `/api/v1/iot/devices/:device_id` | Status + riwayat satu gelang | KBIH Admin |
| POST | `/api/v1/iot/panic` | Trigger panic button (dari app atau gelang) | Jamaah/Device |
| POST | `/api/v1/iot/panic/:incident_id/cancel` | Cancel panic dalam grace period 60 detik | Jamaah |
| WS | `/ws/iot/alerts/:tenant_id` | WebSocket stream alert IoT real-time untuk command center | KBIH Admin |

### 6.6 KBIH/LogisHajj Admin Endpoints

| Method | Endpoint | Deskripsi | Auth |
|---|---|---|---|
| GET | `/api/v1/kbih/dashboard` | Overview stats + alert summary | KBIH Admin |
| GET | `/api/v1/kbih/jamaah` | Daftar jamaah dengan filter & paginasi | KBIH Admin |
| GET | `/api/v1/kbih/jamaah/:id` | Detail lengkap satu jamaah | KBIH Admin |
| POST | `/api/v1/kbih/jamaah/import` | Import CSV jamaah massal | KBIH Admin |
| GET | `/api/v1/kbih/groups` | Daftar rombongan/kloter | KBIH Admin |
| POST | `/api/v1/kbih/groups` | Buat rombongan baru | KBIH Admin |
| POST | `/api/v1/kbih/broadcast` | Kirim pesan broadcast ke jamaah | KBIH Admin |
| GET | `/api/v1/kbih/incidents` | Antrian insiden aktif + riwayat | KBIH Admin/Petugas |
| PATCH | `/api/v1/kbih/incidents/:id` | Update status + catatan penanganan insiden | KBIH Admin/Petugas |
| POST | `/api/v1/kbih/updates` | Post update perjalanan ke jamaah grup | KBIH Admin/Petugas |
| GET | `/api/v1/kbih/reports/readiness` | Laporan kesiapan jamaah | KBIH Admin |
| GET | `/api/v1/kbih/export/jamaah` | Export data jamaah ke CSV | KBIH Admin |

---

## 7. Desain UI/UX

### 7.1 Design Principles

- **Zero Learning Curve:** jamaah usia 50+ harus bisa pakai tanpa tutorial panjang
- **Mobile-First:** 80% pengguna akses via smartphone — Flutter app sebagai entry point utama
- **Emotionally Resonant:** desain mencerminkan kesakralan ibadah, bukan sekadar productivity tool
- **Information Hierarchy:** info paling kritis (panic button, status darurat) selalu accessible
- **Culturally Calibrated:** palet warna, tipografi, dan ikonografi sesuai konteks ibadah Islam Indonesia
- **Accessible by Default:** font min 16sp, kontrast WCAG AA, screen reader support di semua komponen

### 7.2 Design System

| Elemen | Spesifikasi | Justifikasi |
|---|---|---|
| Primary Color | `#0E7C86` (Teal Masjid) | Terinspirasi kubah masjid, tenang dan terpercaya |
| Secondary Color | `#C9A84C` (Emas Ka'bah) | Aksen premium, mencerminkan kemuliaan ibadah |
| Emergency Color | `#DC2626` (Merah) | SOS/panic — instantly recognizable as danger |
| Success Color | `#16A34A` (Hijau) | Checklist selesai, status aman, konfirmasi positif |
| Font (Mobile) | Plus Jakarta Sans | Indonesia-friendly, excellent readability, modern |
| Font (Web Admin) | Inter | Data-dense interfaces, table readability optimal |
| Icon Library | Lucide Icons | Consistent, clean, open source |
| Border Radius | 16px card, 12px button, 8px input | Warm & approachable, not too corporate |
| Spacing System | 4px base grid (4, 8, 12, 16, 24, 32, 48) | Consistent rhythm |

### 7.3 Screen Map

| Platform | Screen / Page | Route / Path | Akses |
|---|---|---|---|
| Flutter | Splash & Onboarding | `/onboarding/*` | Guest |
| Flutter | Login & Register | `/auth/*` | Guest |
| Flutter | Home Dashboard | `/home` | Jamaah |
| Flutter | Checklist Persiapan | `/checklist` | Jamaah |
| Flutter | Manasik Digital | `/manasik` | Jamaah |
| Flutter | Modul Detail + Quiz | `/manasik/:id` | Jamaah |
| Flutter | Dokumen Saya | `/documents` | Jamaah |
| Flutter | Kabar Perjalanan | `/updates` | Jamaah + KBIH |
| Flutter | SOS / Panic Screen | `/sos` | Jamaah |
| Flutter | Profil & Pengaturan | `/profile` | Jamaah |
| Web | Family Tracker | `/tracker/[token]` | Public |
| Web | Admin Dashboard | `/admin` | KBIH Admin |
| Web | Manajemen Jamaah | `/admin/jamaah` | KBIH Admin |
| Web | Detail Jamaah | `/admin/jamaah/[id]` | KBIH Admin |
| Web | Command Center IoT | `/admin/command` | KBIH Admin + Petugas |
| Web | Incident Queue | `/admin/incidents` | KBIH Admin + Petugas |
| Web | Bus & Logistik | `/admin/logistics` | KBIH Admin |
| Web | Broadcast Pesan | `/admin/broadcast` | KBIH Admin |
| Web | Laporan & Export | `/admin/reports` | KBIH Admin |
| Web | Pengaturan Tenant | `/admin/settings` | KBIH Admin |

---

## 8. Roadmap Pengembangan

### 8.1 Strategi MVP untuk Kompetisi (3 Minggu)

Untuk pitch kompetisi GoodStarter x BPKH, MVP difokuskan pada demonstrasi 3 pilar utama dengan cakupan minimal namun impactful. Prinsip: **better to have 5 features that work perfectly than 20 that barely work.**

| Minggu | Focus | Deliverables | Demo-able? |
|---|---|---|---|
| Minggu 1 | Foundation + Core Jamaah | Flutter app: login, dashboard, checklist, manasik basic. FastAPI + PostgreSQL setup, auth JWT, Docker | Partial |
| Minggu 2 | Family Tracker + Incident | Family tracker realtime (WebSocket), Next.js web tracker page, IoT mock simulation, panic button flow, incident queue admin | Ya |
| Minggu 3 | LogisHajj Panel + Polish | Next.js admin: jamaah list, command center mock, broadcast, laporan sederhana. UI polish, demo data seeder, presentation prep | Ya — Full Demo |

### 8.2 Fase Pengembangan Lengkap

| Fase | Nama | Durasi | Scope Utama |
|---|---|---|---|
| Phase 0 | Foundation | Minggu 1 | Repo, CI/CD, Docker, DB schema, auth, design system, base components |
| Phase 1 | Core MVP | Minggu 2-3 | Jamaah app (checklist, manasik, dashboard), family tracker, basic admin |
| **Phase 2** | HajjCare-Link | Minggu 4-5 | IoT device management, panic button full, heat alert, command center |
| Phase 3 | LogisHajj Full | Minggu 6-7 | Bus tracking, manifest QR, room allocation, laporan, export |
| Phase 4 | Hardening | Minggu 8 | Security audit, load testing, onboarding flow, landing page, soft launch |
| Phase 5 | Growth | Bulan 3-6 | Payment gateway, Siskohat API, PWA offline, analitik lanjutan, marketing |
| Phase 6 | Scale | Bulan 6-12 | Kubernetes, Hajj-MicroSave, syarikah integration, B2G contract, Series A prep |

### 8.3 Modul Ditunda (Bukan untuk MVP)

| Modul | Status | Alasan Ditunda | Target Fase |
|---|---|---|---|
| Hajj-MicroSave | Phase 2 | Regulasi fintech kompleks, OJK compliance, butuh partner bank — not core pain point | 2027+ |
| Marketplace Produk | Phase 2 | Distraksi dari core value, tidak memperkuat pitch BPKH, generik | 2027 |
| AI Crowd Prediction | Phase 3 | Butuh data historis dulu, MVP cukup rule-based alerts | 2028 |
| Hardware Manufacturing | Outsourced | Fokus software — gelang dioutsource ke vendor IoT partner (bukan core competency) | Dari awal |

---

## 9. Non-Functional Requirements

### 9.1 Performance Requirements

| Metrik | Target MVP | Target Scale | Cara Ukur |
|---|---|---|---|
| API Response Time (P95) | < 800ms | < 300ms | FastAPI middleware logging + APM |
| Flutter App Start Time | < 3 detik | < 2 detik | Flutter DevTools |
| Family Tracker Load | < 2 detik | < 1 detik | Lighthouse CI |
| WebSocket Latency (IoT) | < 500ms | < 200ms | Custom latency probe |
| Concurrent Users | 1.000 | 240.000+ musim haji | k6 load test |
| Database Query P95 | < 200ms | < 100ms | pg_stat_statements |
| Uptime | 99% | 99.9% | Uptime monitoring |
| Panic Button → Alert | < 5 detik | < 2 detik | End-to-end test |

### 9.2 Security Requirements

- JWT access token expire **15 menit**, refresh token expire **7 hari** — rotasi otomatis
- Row Level Security (RLS) di PostgreSQL — jamaah tidak bisa akses data jamaah lain bahkan jika bypass API
- Private storage bucket — dokumen jamaah hanya accessible via signed URL expire 1 jam
- Multi-tenant isolation: `tenant_id` di semua query, foreign key constraint, RLS policy per tenant
- Rate limiting per IP dan per user menggunakan Redis token bucket
- Input validation dan sanitasi di semua endpoint menggunakan Pydantic (FastAPI)
- Audit log immutable — admin tidak bisa delete log, disimpan terpisah
- Enkripsi NIK dan data sensitif lain di database menggunakan `pgcrypto`
- HTTPS enforced, HSTS header, CSP header di web layer
- Panic button memiliki device token terpisah untuk mencegah spoofing

### 9.3 Skalabilitas

- Multi-tenant dari hari pertama: `tenant_id` + RLS siap untuk ribuan KBIH tanpa perubahan arsitektur
- Stateless FastAPI: semua state di PostgreSQL + Redis, horizontal scaling tinggal tambah container
- Redis PubSub untuk WebSocket: satu channel per tenant, tidak ada bottleneck single server
- MQTT broker terpisah dari API server — IoT load tidak mempengaruhi performance API
- Database connection pooling via PgBouncer untuk handle ribuan concurrent connections
- CDN untuk static assets Flutter web + Next.js — reduce server load
- Read replicas PostgreSQL saat traffic > 10.000 concurrent untuk laporan dan analitik

---

## 10. Analisis Risiko & Mitigasi

| Risiko | Dampak | Prob | Mitigasi | Contingency |
|---|---|---|---|---|
| Data jamaah bocor atau disalahgunakan | Sangat Tinggi | Rendah | RLS ketat, enkripsi NIK, signed URL, audit log, zero-trust principle | Incident response plan, notifikasi jamaah, regulatory disclosure |
| Panic button false alarm massal | Tinggi | Sedang | Grace period 60 detik cancel, konfirmasi 3-detik hold, dedup logic di backend | Supervisor review sebelum eskalasi ke petugas |
| IoT gelang tidak akurat / signal drop | Tinggi | Tinggi | Last-seen timestamp jelas, manual check-in sebagai fallback, alert offline > 30 menit | Protokol pencarian manual jika gelang offline > 1 jam |
| Regulasi Kemenhaj berubah mempengaruhi fitur | Sedang | Sedang | Arsitektur modular, monitor kebijakan aktif, relasi dengan ekosistem resmi sejak awal | Pivot fitur tanpa rebuild arsitektur |
| Adopsi KBIH lambat karena resistensi digital | Tinggi | Tinggi | Free tier permanen, onboarding 1 jam tersedia, versi sederhana tanpa IoT | Program adoption KBIH ambassador + insentif |
| Overload saat puncak musim haji (Juni-Agustus) | Sangat Tinggi | Tinggi | Auto-scaling Docker, Redis caching agresif, load test wajib H-60 sebelum musim haji | Circuit breaker + graceful degradation fitur non-kritis |
| Hardware gelang bermasalah (QC/supply) | Sedang | Sedang | Outsource ke vendor IoT terpercaya, test unit sebelum distribusi, garansi 1 tahun | App-only panic button sebagai fallback tanpa hardware |

---

## 11. Strategi Pitch Kompetisi

### 11.1 Positioning yang Harus Dihindari vs Dituju

| Positioning LEMAH (Hindari) | Positioning KUAT (Gunakan) |
|---|---|
| Kami membuat aplikasi untuk jamaah haji | Kami membangun digital infrastructure untuk operasional haji modern Indonesia |
| Aplikasi manasik + checklist + family tracker | Digital OS yang menghubungkan jamaah, KBIH, petugas, dan Kemenhaj |
| Membantu jamaah mempersiapkan perjalanan | Zero Missing Pilgrims — mengurangi insiden jamaah hilang menjadi nol |
| Platform untuk KBIH mengelola jamaah | Enterprise-grade command center untuk 3.000+ KBIH dan 1.500 travel umrah |
| Kami punya IoT gelang | Kami mengintegrasikan safety IoT layer yang belum ada di ekosistem haji Indonesia |

### 11.2 Struktur Deck Pitch Ideal

| Slide | Judul | Isi Kunci |
|---|---|---|
| 1 | Problem — Yang Tidak Berubah | Jamaah hilang, keluarga tidak tahu, KBIH pakai WhatsApp, data tidak sinkron. Data kuantitatif dari evaluasi haji 2024. |
| 2 | Why Now — Momentum 2026 | Kemenhaj baru, Command Center 2026, Program Kawal Haji, ekosistem API BPKH terbuka. Kami tidak melawan pemerintah, kami memperkuat mereka. |
| 3 | Solution — 3 Pilar | HajjTrack Core + HajjCare-Link IoT + LogisHajj Command Center. Visual arsitektur ecosystem. |
| 4 | Demo / Prototype | Flutter app live demo: dashboard jamaah, panic button, family tracker. Admin panel command center. |
| 5 | Differentiator | Bukan manasik app, bukan booking app. Operational + Safety + Intelligence. API-first, cloud-native, multi-tenant, IoT-enabled. |
| 6 | Market & Business Model | 5,3 juta jamaah aktif. Freemium jamaah + SaaS KBIH + B2G Kemenhaj. ARR proyeksi 3 tahun. |
| 7 | Impact | Zero missing pilgrims. 3.000 KBIH terdigitalisasi. Keluarga mendapat ketenangan. Data ekosistem haji terpusat. |
| 8 | Team & Ask | Profil tim, tech stack proven, apa yang diminta dari inkubasi BPKH. |

### 11.3 Alignment dengan Kriteria GoodStarter x BPKH

| Kriteria Juri | Pemenuhan HajjTrack Ecosystem | Bukti |
|---|---|---|
| Masalah nyata & urgent | Jamaah hilang, koordinasi manual, data tidak sinkron — terjadi setiap musim haji | Laporan evaluasi haji Kemenag 2023-2024 |
| Solusi scalable nasional | Multi-tenant SaaS, cloud-native, Docker, bisa handle 240.000+ jamaah/tahun | Arsitektur dokumen + load test plan |
| Integrasi ekosistem | API-first — siap integrasi Siskohat, BPKH, Kemenhaj, syarikah Saudi | OpenAPI spec + integration roadmap |
| Potensi bisnis jangka panjang | Freemium + SaaS + B2G + hardware IoT — TAM Rp 50T+, antrian haji 40 tahun | Financial projection dalam PRD |
| Bisa diprototipe cepat | Flutter + FastAPI + PostgreSQL — tim developer berpengalaman, MVP 3 minggu | Tech stack + timeline dokumen ini |
| Relevan dengan ekosistem haji-umrah | 100% fokus — tidak ada fitur yang keluar dari konteks haji-umrah | Seluruh modul PRD |

---

## Appendix

### A. Modul yang Ditunda — Hajj-MicroSave (Phase 2 Roadmap)

Hajj-MicroSave adalah fitur tabungan mikro terintegrasi untuk membantu calon jamaah menabung secara incremental menuju biaya haji dan umrah. Dijadikan Phase 2 karena:

- Membutuhkan izin fintech dari OJK dan kemitraan dengan bank syariah
- Compliance regulasi keuangan tinggi — tidak realistis untuk MVP 3 minggu
- Bukan core pain point yang paling urgent dibanding safety dan operasional

**Roadmap Phase 2:** Partnership dengan bank syariah (BSI, Muamalat) atau fintech seperti GoPay, DANA untuk virtual tabungan tujuan haji dengan gamifikasi progress.

### B. Glossary

| Term | Definisi |
|---|---|
| BPKH | Badan Pengelola Keuangan Haji — badan resmi pengelola dana haji Indonesia |
| Kemenhaj | Kementerian Haji — kementerian baru yang menangani urusan haji secara mandiri (2025) |
| KBIH | Kelompok Bimbingan Ibadah Haji — organisasi resmi yang membimbing jamaah haji |
| PPIU | Penyelenggara Perjalanan Ibadah Umrah — travel umrah berizin resmi Kemenag |
| Siskohat | Sistem Komputerisasi Haji Terpadu — sistem resmi Kemenag untuk data haji nasional |
| Nomor Porsi | Nomor antrian haji yang diberikan saat jamaah mendaftar di Kemenag |
| Manasik | Simulasi / latihan tata cara pelaksanaan ibadah haji dan umrah |
| BLE | Bluetooth Low Energy — protokol komunikasi nirkabel hemat daya untuk gelang IoT |
| RFID | Radio Frequency Identification — teknologi identifikasi via gelombang radio |
| MQTT | Message Queuing Telemetry Transport — protokol messaging ringan standar untuk IoT |
| Multi-tenant | Arsitektur software satu sistem melayani banyak organisasi dengan data terisolasi |
| RLS | Row Level Security — fitur keamanan PostgreSQL untuk kontrol akses level baris data |
| JWT | JSON Web Token — standar token autentikasi stateless yang digunakan di API |
| SaaS | Software as a Service — model bisnis software berlangganan berbasis cloud |
| B2G | Business to Government — model bisnis menjual ke instansi pemerintah |
| ARR | Annual Recurring Revenue — pendapatan berulang tahunan dari subscription |

### C. Referensi

- Kementerian Agama RI — data jamaah dan kuota haji: [kemenag.go.id](https://kemenag.go.id)
- Siskohat Online — sistem antrian haji: [haji.kemenag.go.id](https://haji.kemenag.go.id)
- Program GoodStarter x BPKH 2026: [goodstarter.id](https://goodstarter.id) & [bit.ly/BookletDE2026](https://bit.ly/BookletDE2026)
- FastAPI Documentation: [fastapi.tiangolo.com](https://fastapi.tiangolo.com)
- Flutter Documentation: [flutter.dev/docs](https://flutter.dev/docs)
- Next.js 14 Documentation: [nextjs.org/docs](https://nextjs.org/docs)
- MQTT Protocol: [mqtt.org](https://mqtt.org)
- WCAG 2.1 Accessibility Guidelines: [w3.org/WAI/WCAG21](https://w3.org/WAI/WCAG21)
- PostgreSQL Row Level Security: [postgresql.org/docs](https://postgresql.org/docs/current/ddl-rowsecurity.html)

---

*HajjTrack Ecosystem — PRD v2.0 | Confidential | GoodStarter x BPKH 2026 | Mei 2026*
