---
name: sop-ticket
description: Load skill ini saat membuat, memformat, atau mereview tiket/issue project. Berisi aturan, atribut issue, dan ketentuan pembuatan. Untuk template dan contoh lengkap 7 jenis tiket, load juga skill `sop-ticket-templates`.
---

# SOP Tiket

**Department:** Operational | **Division:** Analyst | **Version:** 01

---

## Overview

**Tiket** adalah alat manajemen proyek berbasis web yang digunakan untuk mencatat, melacak, dan mengelola tugas (issue) dalam suatu proyek. Dengan fitur pelacakan tugas, manajemen waktu, dan kontrol akses pengguna, Tiket membantu tim bekerja lebih terstruktur, kolaboratif, dan transparan.

### Department & Division Terlibat

- **Commercial:** Product
- **Engineering:** DevOps, Engineer, Quality Assurance
- **Operational:** Analyst, Project Manager, Support

### Resources

1. Business Analyst (BA)
2. Quality Assurance (QA)
3. Support
4. Project Manager (PM)
5. Developer (Dev)
6. DevOps
7. UI/UX
8. Data
9. Product
10. Lead Project

### Definisi Istilah

- **Issue** — Task atau pekerjaan yang dimasukkan ke dalam Tiket (feature, bug, dll)
- **Priority** — Tingkat urgensi: Low, Normal, High, Urgent, Immediate
- **Assignee** — Orang yang bertanggung jawab utama menyelesaikan issue
- **Assignees** — Anggota lain yang terlibat atau membantu pengerjaan issue
- **Story Point** — Perkiraan kompleksitas/beban kerja (skala Fibonacci 1-13)
- **Parent Task** — Task induk (jika issue bagian dari task yang lebih besar)
- **Lembur (hours)** — Jam kerja tambahan di luar jam kerja normal
- **In Scope** — Penanda apakah issue masuk dalam lingkup milestone
- **Eng** — Engineer, yakni Developer dan Data

---

## Atribut Issue

Setiap issue di Tiket memiliki atribut-atribut berikut yang wajib atau kondisional diisi.

### Priority

Menentukan tingkat urgensi dan dampak dari sebuah issue.

| Priority | Urgensi | Dampak | Tindakan |
|----------|---------|--------|----------|
| Low | Tidak mendesak | Tidak mempengaruhi fungsi utama | Ditunda, dikerjakan bila ada waktu luang |
| Normal | Standard | Berpengaruh sedang terhadap alur kerja | Dikerjakan sesuai jadwal/sprint |
| High | Mendesak | Berdampak pada fitur utama/user langsung | Didahulukan dari task lain |
| Urgent | Sangat mendesak | Menghambat proses kerja tim/klien langsung | Segera ditangani hari yang sama |
| Immediate | Kritikal | Menghentikan operasi sistem / potensi kerugian besar | Tindakan langsung, termasuk di luar jam kerja |

Ketentuan:
- Penggunaan priority **wajib** sesuai urgensinya → Owner: **BA, Product**
- **Urgent** — Waktu respon: 15 menit (working hours), 1 jam (non working hours)
- **Immediate** — Waktu respon: 5 menit (working hours), 30 menit (non working hours)
- **Urgent** — Penyelesaian: < 1 hari (tergantung tingkat kesulitan)
- **Immediate** — Penyelesaian: < 5 jam (tergantung tingkat kesulitan)
- Eskalasi priority **Urgent** wajib didampingi **Lead Project**
- Eskalasi priority **Immediate** wajib didampingi **Lead** + salah satu **Manager** dept Operation/Engineer
- Task priority High-Immediate dengan Assignee/Assignees yang sama pada project berbeda **wajib** dikomunikasikan ke **PM**

### Story Point

Mengukur **kompleksitas, usaha, dan waktu relatif** untuk menyelesaikan sebuah issue. Skala: 1, 2, 3, 5, 8, 13, 21.

| SP | Level | Identifikasi | Contoh |
|----|-------|-------------|--------|
| 1 | Sangat rendah | Sangat sederhana, selesai cepat, tanpa risiko | Perbaikan typo, ubah label, update 1 baris kode |
| 2 | Rendah | Mudah, sedikit logika, minim risiko | Tambah field form, ubah validasi sederhana, update minor UI |
| 3 | Menengah | Ada logika/efek ke data, butuh pengujian ringan | Buat tampilan kartu sederhana, tambah filter, query ringan |
| 5 | Kompleks | Beberapa langkah, koordinasi ringan, risiko pengujian | Halaman form lengkap, API sederhana, otorisasi user |
| 8 | Sangat kompleks | Sangat kompleks, dependensi, koordinasi lintas peran/tim | Role-based access, redesign dashboard, report dinamis |
| 13 | Too Large | Banyak dependensi lintas modul/tim, terlalu besar untuk 8 jam | Penambahan status dokumen baru, penggantian text editor |
| 21 | Sangat Too Large | Skala fitur besar dengan risiko tinggi, butuh koordinasi lintas tim intensif, lintas hari kerja | Modul approval workflow penuh, integrasi multi-endpoint kompleks, kalender scheduling penuh |

Ketentuan:
- Story Point ditentukan oleh **Assignee utama** (bukan Assignees) → Owner: **Engineer**
- BA **wajib** konfirmasi story point ke Assignee utama → Owner: **BA, QA, Product, Support**
- SP >= 8 yang memerlukan > 8 jam → **wajib** dipecah menjadi task yang lebih kecil

#### Referensi Story Point berdasarkan Level Developer & Pattern Pekerjaan

Tabel ini digunakan untuk menentukan SP secara konsisten berdasarkan **level developer** (Senior / Staff / Junior) dan **pattern pekerjaan** yang dikerjakan. Tool otomatis (mis. `/imp.ticket`) wajib merujuk ke tabel ini sebelum menanyakan SP ke user.

| No | Pattern Pekerjaan | Deskripsi Detail | Senior (SP) | Staff (SP) | Junior (SP) |
|----|-------------------|------------------|------------:|-----------:|------------:|
| 1  | Authentication — Login Page (Local) | Halaman login dengan input email & password, client-side validation (required, format email), hit API login, handle response success/error (toast/alert), simpan token/session, redirect ke dashboard sesuai role. Sudah termasuk "remember me" dan guard redirect jika sudah login. | 1 | 2 | 3 |
| 2  | Master Data CRUD — Simple Entity (1 Table, ≤5 Field) | CRUD lengkap untuk entity sederhana (contoh: agama, jenis kelamin, status). Termasuk list dengan pagination + search, form create & edit (modal/page), delete dengan konfirmasi, validasi required/unique, serta response handling. | 1 | 2 | 3 |
| 3  | Form Input — Multi-field Entity (5–10 Field) | Form input data karyawan dengan 5–10 field campuran (text, email, phone, date, select, textarea), validasi per-field + cross-field, simpan via API, handle error backend (422), redirect/flash message setelah submit. | 1 | 2 | 3 |
| 4  | Table — Search & Multi-criteria Filter | Search box dengan debounce, filter dropdown 2–3 kriteria (status, tanggal range, kategori), reset filter, refresh tabel via API (server-side filter), update URL query agar bisa di-share. | 1 | 2 | 2 |
| 5  | Data Export — Excel/CSV Download | Tombol export dengan opsi format (xlsx/csv), generate file di backend sesuai filter aktif tabel, handle dataset medium (±10k row), download stream ke browser, nama file bertanggal. | 2 | 3 | 3 |
| 6  | File Upload — Single File/Image with Preview | Input file dengan drag-drop, preview thumbnail gambar, validasi tipe (jpg/png/pdf) & ukuran (mis. ≤2MB), upload ke storage (S3/local disk), tampilkan URL/hasil + tombol hapus/ganti. | 1 | 2 | 3 |
| 7  | Password Reset — Email Token Flow | Form request reset (input email), generate token hash + expiry, kirim email dengan link reset (template HTML), halaman form password baru, validasi token (existence + not expired), update password ter-hash, invalidate token setelah dipakai. | 2 | 3 | 3 |
| 8  | Role & Permission — RBAC Matrix | CRUD role dinamis, CRUD permission per-module (read/write/update/delete), matrix assignment permission ke role, assign multiple role ke user, middleware/policy cek permission di route & UI (hide button), seeder role default. | 8 | 13 | 13 |
| 9  | Dashboard — 5–7 Widget Charts | Layout responsive dashboard, 5–7 chart (bar, line, pie, donut, stat card), query data aggregate (group by periode/kategori), filter global periode (today/week/month/custom), loading state per widget, empty state. | 8 | 13 | 21 |
| 10 | PDF Report — Templated Document | Desain template PDF (header, body tabel, footer, page number), query data report, render dengan library (DomPDF/WeasyPrint/Puppeteer), preview di browser (iframe), tombol download, handle report besar (chunking). | 5 | 8 | 13 |
| 11 | Approval Workflow — Sequential Multi-level | Submit request oleh user, routing otomatis ke approver L1 → L2 → L3 (config level), notifikasi in-app + email ke approver aktif, action approve/reject dengan catatan wajib, dashboard tracking status real-time, audit log (siapa/kapan/catatan). | 13 | 13 | 21 |
| 12 | External API Integration — Multi Endpoint | Setup auth (OAuth2/API key) ke service eksternal, wrapper/client untuk 5–7 endpoint, mapping response ke DTO/model internal, error handling (retry + fallback), logging request/response ke DB/file, unit test dengan mock. | 8 | 13 | 21 |
| 13 | Scheduling — Calendar View with CRUD | Calendar view (month/week/day toggle) dengan library (FullCalendar/Schedule-X), CRUD event via modal, drag & drop untuk reschedule, validasi konflik jadwal (overlap), reminder notifikasi, recurring event (daily/weekly/monthly). | 13 | 21 | 21 |
| 14 | Background Job — Queue Worker | Setup queue system (Redis/RabbitMQ/database), definisi job class (mis. send bulk email, generate heavy report), dispatcher dari controller, worker process + supervisor, retry policy dengan backoff, logging status (pending/processing/done/failed) + UI monitoring. | 5 | 8 | 13 |

Cara pakai tabel:
- Cocokkan pekerjaan yang akan ditiketkan dengan pattern di kolom "Pattern Pekerjaan"
- Pilih nilai SP sesuai **level developer** yang dikonfirmasi (Senior / Staff / Junior)
- Jika pekerjaan **gabungan beberapa pattern** (contoh: CRUD + Export + Filter) → jumlahkan SP masing-masing pattern, lalu bulatkan ke skala Fibonacci terdekat (1, 2, 3, 5, 8, 13, 21)
- Jika total SP hasil penjumlahan > 13 → **wajib** pecah issue menjadi beberapa child task (kecuali tracker Milestone). SP 21 hanya boleh muncul pada tracker Milestone atau epic/parent task, bukan pada issue yang harus selesai ≤ 8 jam
- Jika pekerjaan **tidak cocok dengan pattern manapun** → tentukan SP manual berdasarkan tabel "Level" (SP 1–21) di atas dan konfirmasi ke Assignee utama
- Sertakan alasan penentuan SP pada note/deskripsi tiket (contoh: "SP 2 berdasarkan pattern 'Master Data CRUD' untuk level Staff")

### Durasi Pengerjaan (Jam)

Pencatatan waktu aktual yang dibutuhkan untuk menyelesaikan issue, dalam satuan **jam**.

- Durasi **wajib** diisi oleh Assignee utama setelah issue selesai dikerjakan → Owner: **Assignee**
- Durasi yang dicatat adalah waktu kerja aktual (bukan elapsed time)
- Jika issue dikerjakan lebih dari 1 hari, durasi tetap dihitung dalam total jam kerja aktual

### In Scope

Menunjukkan apakah suatu issue termasuk dalam lingkup/cakupan project. Ada pada tracker **Feature** dan **Change Request**.

- Jika issue tidak masuk dalam list pekerjaan di milestone manapun → **wajib** ubah ke `No` → Owner: **BA, QA, Product, Support**

### Open Tiket

Penanda bahwa issue dapat dikerjakan oleh engineer di luar tim project tanpa perlu onboarding. Issue dengan penanda ini bersifat **independen** — tidak membutuhkan pemahaman mendalam tentang bisnis proses atau arsitektur khusus project.

Contoh issue yang cocok ditandai Open Tiket:
- CRUD master data (Create, Read, Update, Delete)
- Pembuatan halaman list dengan search & pagination
- Pembuatan form sederhana
- Perbaikan UI/styling

Contoh issue yang **tidak cocok**:
- Fitur yang membutuhkan pemahaman alur bisnis (approval flow, kalkulasi kompleks)
- Integrasi dengan sistem eksternal yang spesifik project
- Bug yang membutuhkan konteks historis project

Ketentuan:
- BA/Product **wajib** menandai issue yang memenuhi kriteria Open Tiket → Owner: **BA, Product**
- Issue Open Tiket **wajib** memiliki deskripsi yang lengkap dan self-contained (tidak bergantung pada konteks lain)
- PM dapat meng-assign issue Open Tiket ke engineer dari project lain yang sedang available → Owner: **PM**

---

## Ketentuan Pembuatan Issue

- Issue yang dibuat **wajib** dapat dikerjakan dalam **maksimal 8 jam**
- Issue yang memerlukan > 8 jam **wajib** dipecah menjadi child task yang lebih kecil (kecuali tracker Milestone)
- BA, QA, Product, Support **wajib** mendokumentasikan pekerjaan pribadinya di channel tiket masing-masing project
- Seluruh resources **wajib** mendokumentasikan pekerjaan di luar project pada channel **Adhoc Task**
- Apabila pekerjaan memiliki **sub fitur** → wajib dicantumkan pada subject issue
- Apabila pekerjaan untuk **lebih dari 1 role user** → wajib dipecah menjadi task yang memiliki 1 role user

---

## Template Issue

> Untuk template lengkap 7 jenis tiket (Feature, Milestone, Bug, Change Request, Design, Support, Blocker) beserta contoh, load skill `sop-ticket-templates`.

### Daftar Jenis Tiket

| # | Jenis | Format Subject | Kapan Digunakan |
|---|-------|---------------|-----------------|
| 1 | **Feature** | `[FEAT] Fitur - Sub Fitur - Aktivitas` | Fitur baru |
| 2 | **Milestone** | `[MILESTONE] Nama Milestone` | Pengelompokan fitur per sprint/fase |
| 3 | **Bug** | `[BUG] Fitur - Nama Bug` | Laporan bug |
| 4 | **Change Request** | `[CR] Fitur - Sub Fitur - Aktivitas` | Perubahan fitur existing |
| 5 | **Design** | `[DESIGN] Fitur - Sub Fitur - Aktivitas` | Pembuatan desain UI/UX |
| 6 | **Support** | `[SUPPORT] Modul - Permintaan` | Permintaan bantuan/koreksi data |
| 7 | **Blocker** | `[BLOCKER] Modul - Masalah` | Hambatan yang memblok task lain |
