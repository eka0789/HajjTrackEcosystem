---
name: sop-plan
description: Load skill ini saat masuk plan mode atau membuat implementation plan. Berisi overview, aturan, dan template section inti (Integration Points, Analisis Dampak, File Changes). Untuk template lengkap semua section dan contoh, load juga skill `sop-plan-lengkap`.
---

# SOP Implementation Plan

**Department:** Engineering | **Version:** 02

---

## Overview

**Implementation Plan** adalah dokumen teknis yang mendeskripsikan secara detail bagaimana sebuah fitur akan diimplementasikan. Plan ditulis saat **Plan Mode** pada workflow `/imp.dev` dan harus disetujui user sebelum eksekusi dimulai.

### Level Plan

Tidak semua task butuh plan lengkap. Gunakan level yang sesuai dengan kompleksitas task:

| Level | Kapan Digunakan | Section yang Ditulis |
|-------|----------------|---------------------|
| **Lengkap** | Fitur CRUD baru, halaman baru, integrasi sistem, perubahan DB schema, fitur yang melibatkan 5+ file | Semua section WAJIB + section OPSIONAL yang relevan |
| **Ringkas** | Tambah field, tambah endpoint, perubahan logic di 2-4 file, UI minor yang butuh koordinasi backend-frontend | File Changes + section yang relevan saja (misal: Database Schema jika ada perubahan DB, Flow jika ada halaman baru) |
| **Skip** (plan bawaan Claude) | Fix bug 1-2 file, ubah label/warna, tambah validasi, refactor internal tanpa perubahan API/DB | Tidak perlu format sop-plan — gunakan plan mode bawaan Claude |

**Panduan memilih level:**
- Jika task melibatkan **model baru + view + template** → Lengkap
- Jika task melibatkan **perubahan DB tanpa halaman baru** → Ringkas (fokus Database Schema + Architecture + File Changes)
- Jika task melibatkan **hanya frontend/template** → Ringkas (fokus Flow per Halaman + File Changes)
- Jika task **tidak mengubah DB dan hanya sentuh 1-2 file** → Skip

### Aturan Penting

1. **WAJIB explore codebase** sebelum menulis plan — naming convention, file structure, dan patterns HARUS mengikuti yang sudah ada di project
2. **DILARANG berasumsi** — jika ada informasi yang tidak jelas, tanyakan ke user
3. **DILARANG hardcode nomor migration** — biarkan Django auto-generate
4. **Service layer KONSISTEN** — semua operasi bisnis melalui service, termasuk create dan update (bukan hanya get dan delete)
5. **HTMX interactions WAJIB spesifik** — cantumkan `hx-get/post`, `hx-target`, `hx-swap` untuk setiap interaksi
6. **UI kompleks HARUS detail** — deskripsi komponen visual (kalender, chart, tree) harus spesifik, bukan ambigu seperti "grid atau sliding"

---

## Daftar Section

| # | Section | Penjelasan | Wajib |
|---|---------|-----------|-------|
| 1 | **Tech Stack** | Framework, database, frontend, package manager | Ya |
| 2 | **Django App / Module** | Nama app, NEW atau UPDATE, schema database | Ya |
| 3 | **Database Schema & Tables** | Tabel, field dengan tipe & constraint, choices/enum | Ya (jika ada perubahan DB) |
| 4 | **Flow per Halaman** | View, URL, template, service method, komponen UI, HTMX, aksi user | Ya |
| 5 | **Layout Tampilan** | ASCII wireframe/blueprint setiap halaman (baru & existing yang diubah) — posisi komponen, grid, responsive. Komponen baru ditandai `(NEW)` | Ya (jika task melibatkan UI) |
| 6 | **Integration Points** | Halaman/komponen existing yang perlu diubah agar fitur baru bisa diakses user | Ya |
| 7 | **Analisis Dampak Flow Existing** | (A) Cek kontradiksi business flow/aturan bisnis existing, (B) Cek bentrok teknis | Ya |
| 8 | **Architecture per Layer** | Model, Form, Service, View, URL, Template, Migration | Ya |
| 9 | **File Changes** | Tree view semua file dengan marker NEW / UPDATE | Ya |
| 10 | **Error Handling** | Custom exceptions, response codes, validasi khusus | Jika ada |
| 11 | **Catatan Migration** | Seed data, schema baru, dependencies antar migration | Jika ada |
| 12 | **Install Command** | Package baru yang perlu di-install | Jika ada |
| 13 | **Environment Variables** | Variabel baru yang diperlukan | Jika ada |
| 14 | **Research Findings** | Temuan riset eksternal: best practice, library, pattern, anti-pattern | Jika ada research |

> **Untuk level Lengkap:** load skill `sop-plan-lengkap` untuk template section 1-5, 8, 10-14, dan contoh CRUD lengkap.
> Skill ini berisi template section 6, 7, dan 9 yang digunakan di semua level plan.

---

## Template

### 6. Integration Points (WAJIB)

Fitur baru HARUS terhubung ke navigasi/UI existing. Section ini mendokumentasikan halaman dan komponen **yang sudah ada** yang perlu dimodifikasi agar user bisa mengakses fitur baru.

```
Integration Points:

1. <Nama halaman/komponen existing> (<file path>):
   - Perubahan: <apa yang ditambahkan — tombol, link, menu item, tab, dll>
   - Posisi: <di mana tepatnya — setelah elemen X, di sidebar section Y, dll>
   - Akses: <URL tujuan atau aksi yang di-trigger>
   - Permission: <permission yang diperlukan untuk tampilkan, jika ada>

2. <Nama halaman/komponen existing> (<file path>):
   - Perubahan: <apa yang ditambahkan>
   - Posisi: <di mana tepatnya>
   - Akses: <URL tujuan>
```

**Aturan Integration Points:**
- **WAJIB minimal 1 entry point** — fitur tanpa entry point = fitur yang tidak bisa diakses user
- Cek semua kemungkinan: sidebar menu, navbar, dashboard widget, halaman parent/list, breadcrumb, tombol aksi di halaman terkait, search results
- Jika fitur diakses via **seed menu item** (migration), tetap cantumkan di sini DAN di Catatan Migration
- Jika fitur diakses via **tombol/link di halaman existing**, cantumkan file template yang perlu diubah — file ini HARUS masuk di File Changes
- Untuk CRUD di bawah modul existing: pastikan halaman list parent punya tombol/link ke fitur baru

---

### 7. Analisis Dampak Flow Existing (WAJIB)

Section ini mendokumentasikan hasil analisis dampak perubahan terhadap flow yang sudah berjalan di project. Mencakup **dua dimensi**: kontradiksi business flow (aturan bisnis) DAN dampak teknis (file/dependency). Tujuannya mencegah baik bentrok logic maupun bentrok teknis.

```
Analisis Dampak:

A. Kontradiksi Business Flow:

1. <Nama flow/aturan bisnis existing>:
   - Modul: <nama modul/app>
   - Flow existing: <deskripsi singkat aturan bisnis yang sudah berjalan>
   - Relasi dengan task: <bagaimana task baru berinteraksi dengan flow ini>
   - Kontradiksi: <ada / tidak ada> — <jika ada: jelaskan apa yang berkontradiksi>
   - Resolusi: <bagaimana kontradiksi diselesaikan — sesuaikan task / ubah flow existing / tambah guard condition>
   - Status: <aman / sudah dikonfirmasi ke user / perlu perhatian>

B. Dampak Teknis:

1. <Nama flow/fitur existing yang terdampak>:
   - File terdampak: <path file>
   - Jenis dampak: <URL conflict / model dependency / service caller / signal/hook / middleware / shared template>
   - Detail: <penjelasan spesifik bagaimana flow existing bisa terdampak>
   - Mitigasi: <langkah yang diambil agar flow existing tidak rusak>
   - Status: <aman — sudah dikonfirmasi / perlu perhatian saat testing>

Kesimpulan: <ringkasan — apakah ada kontradiksi bisnis atau risiko teknis tinggi, atau semua aman>
```

**Aturan Analisis Dampak:**

_Kontradiksi Business Flow (bagian A):_
- **WAJIB untuk SEMUA task** termasuk fitur baru — fitur baru bisa berkontradiksi dengan aturan bisnis existing walaupun tidak menyentuh file existing
- Baca service layer dan model constraint di modul terkait untuk pahami aturan bisnis yang sudah ada
- Cek minimal: validasi/constraint existing, state machine/status flow, aturan approval/permission, business rule di service layer, asumsi antar-modul
- Jika ditemukan kontradiksi, **WAJIB sudah dikonfirmasi ke user** via `AskUserQuestion` sebelum plan disetujui
- Resolusi harus konkret — bukan "nanti dipikirkan", tapi keputusan jelas (misal: "tambah guard `if status != PAID`", "ubah flow existing dengan approval ke user")
- Jika tidak ada kontradiksi, tetap cantumkan singkat (flow apa yang dicek) agar reviewer tahu sudah dianalisis

_Dampak Teknis (bagian B):_
- **WAJIB jika task menyentuh file UPDATE** — task yang hanya membuat file baru tanpa mengubah existing boleh skip bagian B
- Cek minimal: URL conflicts, model/DB dependencies, service callers, signals/hooks/observers, shared templates/partials
- Jika analisis menemukan potensi bentrok teknis, **WAJIB sudah dikonfirmasi ke user** via `AskUserQuestion`
- Mitigasi harus konkret — bukan hanya "hati-hati", tapi langkah spesifik (misal: "tambah backward-compatible parameter default", "update caller X di file Y")
- Flow yang **aman** (tidak ada dampak) tetap dicantumkan singkat agar reviewer tahu sudah dicek

---

### 9. File Changes (WAJIB)

```
File Changes:
├── app/<app_name>/                         # <NEW/UPDATE> <deskripsi>
│   ├── models/
│   │   ├── __init__.py                     # UPDATE: export <Model>
│   │   └── <model>.py                      # NEW: Model <NamaModel>
│   ├── forms/
│   │   ├── __init__.py                     # UPDATE: export <Form>
│   │   └── <form>.py                       # NEW: <NamaForm>
│   ├── services/
│   │   ├── __init__.py                     # UPDATE: export <Service>
│   │   └── <service>.py                    # NEW: <NamaService>
│   ├── views/
│   │   ├── __init__.py                     # UPDATE: export view functions
│   │   └── <view>.py                       # NEW: CRUD views (FBV)
│   ├── urls/
│   │   ├── __init__.py                     # UPDATE: include <module> urls
│   │   └── <url>.py                        # NEW: URL patterns
│   ├── templates/<app_name>/<sub>/
│   │   ├── list.html                       # NEW: halaman list
│   │   ├── _table.html                     # NEW: partial tabel (HTMX) — HANYA jika ada filter/search dinamis
│   │   ├── form.html                       # NEW: form create/edit
│   │   └── _delete_modal.html              # NEW: modal konfirmasi delete
│   └── migrations/
│       └── XXXX_<description>.py           # NEW: auto-generated
```

Gunakan `#` untuk komentar singkat di setiap file. Marker: `NEW` untuk file baru, `UPDATE` untuk file yang dimodifikasi.
