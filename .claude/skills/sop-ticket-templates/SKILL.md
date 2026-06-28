---
name: sop-ticket-templates
description: Template lengkap 7 jenis tiket (Feature, Milestone, Bug, Change Request, Design, Support, Blocker) beserta contoh. Load skill ini saat memformat tiket — base skill `sop-ticket` berisi aturan dan atribut saja.
---

# SOP Tiket — Template Issue

> Skill ini berisi template dan contoh lengkap. Untuk aturan, atribut, dan ketentuan, lihat skill `sop-ticket`.

---

## 1. Feature

Format subject:

```
[FEAT] Nama Fitur - Nama Sub Fitur - Nama Aktivitas
```

Deskripsi wajib memuat item-item berikut:

| Item | Penjelasan | Wajib |
|------|-----------|-------|
| **Role user** | Role yang menggunakan fitur ini. Hanya 1 role per issue. Jika lebih dari 1 role, pecah menjadi issue terpisah. | Ya |
| **User Stories** | Narasi kebutuhan user dengan format: "Sebagai [role], saya ingin [aksi] agar [manfaat]" | Ya |
| **Goal / Expected result** | Hasil akhir yang diharapkan setelah fitur selesai. Tulis dalam bullet points. | Ya |
| **URL** | Daftar URL/endpoint halaman yang terkait fitur ini. | Ya |
| **Fields** | Daftar field/kolom yang dibutuhkan beserta tipe data dan validasinya. | Jika ada form |
| **Flow** | Langkah-langkah alur kerja fitur dari awal sampai akhir. Tulis bernomor per halaman/aksi. | Ya |
| **Constraint** | Batasan atau aturan bisnis yang harus dipenuhi (permission, validasi, dll). | Jika ada |
| **Desain** | Link ke desain UI/UX (Figma, dll). | Jika ada |
| **ERD** | Link atau gambaran relasi database. | Jika ada |
| **To Do** | Langkah-langkah teknis yang harus dikerjakan oleh engineer. Tulis spesifik dan bernomor. | Ya |
| **Acceptance Criteria** | Checklist yang harus terpenuhi agar fitur dianggap selesai. Gunakan format `- [ ]`. | Ya |

**Contoh** (dari fitur CRUD Perusahaan):

```
[FEAT] Master Data - CRUD Perusahaan

Role user: Superuser only

User Stories:
- Sebagai superuser, saya ingin bisa mengelola data perusahaan (CRUD)
  agar dapat mengatur tenant dalam sistem multi-tenant

Goal / Expected result:
- Superuser dapat membuat, melihat, mengubah, dan menghapus data perusahaan
- Data perusahaan menjadi basis untuk multi-tenant system
- User biasa tidak bisa akses menu ini

URL:
- /perusahaan (list)
- /perusahaan/create (create)
- /perusahaan/<id>/edit (update)
- /perusahaan/<id>/delete (delete)

Fields:
- nama: CharField, required, unique
- alamat: TextField, optional

Flow:

1. List Perusahaan (/perusahaan):
   - Tampilkan tabel dengan kolom: No, Nama, Alamat, Aksi
   - Fitur search by nama
   - Pagination (10 per page)
   - Tombol "Tambah Perusahaan"
   - Aksi: Edit, Delete

2. Create Perusahaan (/perusahaan/create):
   - Form: nama (required), alamat (optional)
   - Validasi: nama harus unique
   - Submit → redirect ke list dengan success message

3. Edit Perusahaan (/perusahaan/<id>/edit):
   - Form pre-filled dengan data existing
   - Submit → redirect ke list dengan success message

4. Delete Perusahaan (/perusahaan/<id>/delete):
   - Konfirmasi dialog sebelum delete
   - Cek apakah ada user terkait (jika ada, tidak bisa delete)
   - Submit → redirect ke list dengan success message

Constraint:
- Hanya superuser yang bisa akses (is_superuser=True)
- Non-superuser mendapat 403 Forbidden
- Nama perusahaan harus unique
- Tidak bisa delete perusahaan yang masih punya user

To Do:
1. Buat Django app baru: perusahaan
2. Buat model Perusahaan dengan schema perusahaan
3. Tambah field perusahaan di model Profil (ForeignKey, nullable)
4. Buat views untuk CRUD (ListView, CreateView, UpdateView, DeleteView)
5. Buat templates untuk list, form, dan confirm delete
6. Tambah URL patterns
7. Implementasi search dan pagination
8. Tambah permission check (superuser only)
9. Register app di INSTALLED_APPS

Acceptance Criteria:
- [ ] Django app 'perusahaan' terbuat dan terdaftar di INSTALLED_APPS
- [ ] Model Perusahaan tersedia dengan field: nama, alamat
- [ ] Model Profil memiliki field perusahaan (ForeignKey, nullable)
- [ ] Halaman list menampilkan semua perusahaan dengan pagination
- [ ] Search by nama berfungsi
- [ ] Form create berfungsi dengan validasi unique nama
- [ ] Form edit berfungsi
- [ ] Delete dengan konfirmasi berfungsi
- [ ] Delete blocked jika masih ada user terkait
- [ ] Hanya superuser yang bisa akses (non-superuser dapat 403)
- [ ] Success message muncul setelah setiap operasi
```

---

## 2. Milestone

Format subject:

```
[MILESTONE] Nama Milestone
```

Deskripsi wajib memuat item-item berikut:

| Item | Penjelasan | Wajib |
|------|-----------|-------|
| **List Fitur** | Daftar fitur yang termasuk dalam milestone ini. Tulis bernomor. | Ya |
| **Resources** | Daftar anggota tim yang terlibat dalam milestone beserta role-nya. | Ya |
| **Timeline** | Target waktu mulai dan selesai milestone. | Ya |

**Contoh:**

```
[MILESTONE] Milestone 1 - Setup & Authentication

List Fitur:
1. Setup project (Django, PostgreSQL, Tailwind, DaisyUI)
2. SSO Google Login
3. Halaman Dashboard (placeholder)

Resources:
- Backend Engineer: Budi
- QA: Ani
- BA: Rina

Timeline: 1 Jan 2026 - 14 Jan 2026
```

---

## 3. Bug

Format subject:

```
[BUG] Nama Fitur - Nama Bug
```

Deskripsi wajib memuat item-item berikut:

| Item | Penjelasan | Wajib |
|------|-----------|-------|
| **Role User** | Role user yang mengalami bug. | Ya |
| **Current Condition** | Kondisi saat ini (apa yang terjadi/salah). | Ya |
| **Expected Result** | Kondisi yang seharusnya terjadi. | Ya |
| **Link Halaman** | URL halaman tempat bug terjadi. | Ya |
| **Step to Reproduce** | Langkah-langkah untuk mereproduksi bug. Tulis bernomor. | Ya |
| **Evidence** | Screenshot, video, atau log error sebagai bukti. | Ya |
| **Environment** | Tempat bug terjadi: Staging / Production / Both. | Ya |

**Contoh:**

```
[BUG] Master Data - Perusahaan - Delete masih bisa walau ada user terkait

Role User: Superuser

Current Condition:
- Superuser bisa menghapus perusahaan meskipun masih ada user yang terikat
- Setelah dihapus, user terkait kehilangan relasi perusahaan (null)

Expected Result:
- Sistem menolak delete dan menampilkan pesan error:
  "Tidak dapat menghapus, masih ada X user terkait"

Link Halaman: /perusahaan/3/delete

Step to Reproduce:
1. Login sebagai superuser
2. Buka halaman /perusahaan
3. Klik tombol Delete pada perusahaan yang memiliki user terkait
4. Klik konfirmasi delete
5. Perusahaan terhapus tanpa error

Evidence:
- (screenshot / video / log error)

Environment: Staging
```

---

## 4. Change Request

Format subject:

```
[CR] Nama Fitur - Nama Sub Fitur - Nama Aktivitas
```

Deskripsi wajib memuat item-item berikut:

| Item | Penjelasan | Wajib |
|------|-----------|-------|
| **User Story** | Narasi kebutuhan perubahan: "Sebagai [role], saya ingin [perubahan] agar [manfaat]" | Ya |
| **Role User** | Role yang terdampak perubahan ini. | Ya |
| **Link Halaman** | URL halaman yang akan diubah. | Ya |
| **Current Condition** | Kondisi/fitur saat ini sebelum diubah. | Ya |
| **Evidence Current Condition** | Screenshot/video kondisi saat ini sebagai referensi. | Ya |
| **Goal / Expected Result** | Hasil yang diharapkan setelah perubahan diterapkan. | Ya |
| **To Do** | Langkah-langkah detail perubahan yang harus dilakukan, disertai letak dan/atau desain. | Ya |

**Contoh:**

```
[CR] Master Data - Perusahaan - Tambah field nomor telepon

User Story:
- Sebagai superuser, saya ingin bisa menyimpan nomor telepon perusahaan
  agar data kontak perusahaan lebih lengkap

Role User: Superuser

Link Halaman:
- /perusahaan/create
- /perusahaan/<id>/edit

Current Condition:
- Form perusahaan hanya memiliki field: nama, alamat
- Tidak ada tempat untuk menyimpan nomor telepon

Evidence Current Condition:
- (screenshot form perusahaan saat ini)

Goal / Expected Result:
- Form perusahaan memiliki field tambahan: nomor telepon (optional)
- Nomor telepon tampil di tabel list perusahaan
- Validasi format nomor telepon (hanya angka, 10-15 digit)

To Do:
1. Tambah field telepon (CharField, max 15, nullable) di model Perusahaan
2. Buat migration baru
3. Update form: tambah input telepon di bawah field alamat
4. Update template list: tambah kolom Telepon di tabel
5. Tambah validasi regex untuk format nomor telepon
```

---

## 5. Design

Format subject:

```
[DESIGN] Nama Fitur - Nama Sub Fitur - Nama Aktivitas
```

Deskripsi wajib memuat item-item berikut:

| Item | Penjelasan | Wajib |
|------|-----------|-------|
| **User Story** | Narasi kebutuhan desain: "Sebagai [role], saya ingin [tampilan/alur] agar [manfaat]" | Ya |
| **Role User** | Role user yang akan menggunakan halaman/komponen ini. | Ya |
| **Flowchart** | Link atau gambaran alur proses dari halaman/fitur yang akan didesain. | Ya |
| **Expected Result** | Hasil desain yang diharapkan. | Ya |
| **[form] List field mandatory** | Daftar field wajib diisi pada form (jika ada form). | Jika ada form |
| **[form] List field non-mandatory** | Daftar field opsional pada form (jika ada form). | Jika ada form |
| **List komponen** | Daftar komponen UI yang harus ada di halaman (tabel, tombol, modal, dll). | Ya |
| **To Do** | Langkah-langkah detail pembuatan desain. | Ya |

**Contoh:**

```
[DESIGN] Master Data - Perusahaan - Halaman List & Form

User Story:
- Sebagai superuser, saya ingin halaman pengelolaan perusahaan yang rapi
  agar mudah mencari, menambah, dan mengedit data perusahaan

Role User: Superuser

Flowchart:
- List → Klik Tambah → Form Create → Submit → Kembali ke List
- List → Klik Edit → Form Edit (pre-filled) → Submit → Kembali ke List
- List → Klik Delete → Modal Konfirmasi → Submit → Kembali ke List

Expected Result:
- Halaman list dengan tabel yang rapi, search bar, dan pagination
- Form create/edit yang clean dengan validasi inline
- Modal konfirmasi delete

[form] List field mandatory:
- Nama perusahaan (text input)

[form] List field non-mandatory:
- Alamat (textarea)

List komponen yang harus ada di halaman:
- Search bar (di atas tabel)
- Tabel dengan kolom: No, Nama, Alamat, Aksi
- Tombol "Tambah Perusahaan" (primary button)
- Tombol Edit (icon) per row
- Tombol Delete (icon) per row
- Pagination (di bawah tabel)
- Modal konfirmasi delete

To Do:
1. Desain halaman list perusahaan (tabel + search + pagination)
2. Desain form create/edit perusahaan
3. Desain modal konfirmasi delete
4. Gunakan komponen DaisyUI: table, input, textarea, button, modal, pagination
```

---

## 6. Support

Format subject:

```
[SUPPORT] Nama Fitur/Modul - Nama Permintaan
```

Deskripsi wajib memuat item-item berikut:

| Item | Penjelasan | Wajib |
|------|-----------|-------|
| **Requester** | Nama dan role orang yang meminta bantuan (klien, user internal, dll). | Ya |
| **Kategori** | Jenis permintaan: Data Correction, Configuration, Access, Technical Assistance, dll. | Ya |
| **Deskripsi Permintaan** | Penjelasan detail apa yang diminta. | Ya |
| **Alasan / Latar Belakang** | Mengapa permintaan ini diperlukan. | Ya |
| **Link Halaman** | URL halaman terkait (jika ada). | Jika ada |
| **Evidence** | Screenshot, email, atau bukti permintaan. | Ya |
| **Expected Result** | Hasil yang diharapkan setelah support selesai. | Ya |

**Contoh:**

```
[SUPPORT] Master Data - Perusahaan - Koreksi nama perusahaan

Requester: Ani (Admin PT ABC)

Kategori: Data Correction

Deskripsi Permintaan:
- Nama perusahaan "PT ABC Indoensia" salah ketik
- Perlu diubah menjadi "PT ABC Indonesia"

Alasan / Latar Belakang:
- Nama perusahaan tampil di semua dokumen dan laporan
- Klien melaporkan via email bahwa nama salah sejak awal input

Link Halaman: /perusahaan/5/edit

Evidence:
- (screenshot email permintaan dari klien)

Expected Result:
- Nama perusahaan berubah menjadi "PT ABC Indonesia"
- Semua laporan yang menampilkan nama perusahaan terupdate
```

---

## 7. Blocker

Format subject:

```
[BLOCKER] Nama Fitur/Modul - Nama Masalah
```

Deskripsi wajib memuat item-item berikut:

| Item | Penjelasan | Wajib |
|------|-----------|-------|
| **Issue yang Terhambat** | Daftar issue/task yang terhambat karena blocker ini. Cantumkan ID tiket jika ada. | Ya |
| **Deskripsi Masalah** | Penjelasan detail apa yang menjadi hambatan. | Ya |
| **Dampak** | Apa yang terjadi jika blocker tidak segera diselesaikan. | Ya |
| **Penyebab** | Root cause atau dugaan penyebab (jika sudah diketahui). | Jika diketahui |
| **Solusi yang Diusulkan** | Opsi solusi yang sudah diidentifikasi. | Jika ada |
| **PIC yang Dibutuhkan** | Siapa yang bisa menyelesaikan blocker ini (role/nama). | Ya |

**Contoh:**

```
[BLOCKER] Master Data - Perusahaan - Schema database belum dibuat oleh DevOps

Issue yang Terhambat:
- #1234 [FEAT] Master Data - CRUD Perusahaan
- #1235 [FEAT] Master Data - CRUD User

Deskripsi Masalah:
- Schema "perusahaan" belum dibuat di database staging
- Migration tidak bisa dijalankan karena schema belum tersedia
- Development sudah selesai tapi tidak bisa di-test

Dampak:
- 2 tiket feature tertahan, tidak bisa masuk QA testing
- Timeline milestone 1 terancam mundur

Penyebab:
- Request pembuatan schema sudah diajukan 3 hari lalu tapi belum dikerjakan

Solusi yang Diusulkan:
1. DevOps membuat schema "perusahaan" di database staging
2. Jalankan: CREATE SCHEMA IF NOT EXISTS perusahaan;

PIC yang Dibutuhkan: DevOps
```
