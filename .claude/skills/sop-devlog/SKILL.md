---
name: sop-devlog
description: Load skill ini setelah selesai mengerjakan task yang mengubah kode. Berisi format dokumentasi development log yang di-update secara kumulatif di folder docs/devlogs/ selama branch aktif.
---

# SOP Development Log

**Department:** Engineering | **Version:** 01

---

## Overview

**Development Log** adalah dokumen kumulatif yang mencatat hasil pekerjaan pada sebuah branch. Dibuat saat commit pertama dan **di-update setiap kali ada commit berikutnya** pada branch yang sama. File ini ikut ter-commit bersama kode sehingga menjadi bagian dari git history.

Tujuan: developer lain (atau diri sendiri di masa depan) bisa memahami konteks pekerjaan tanpa harus baca semua kode dan commit history.

**Kapan harus update devlog:**
- **Setiap kali prompt yang mengubah kode selesai** — baik via `/imp.dev`, `/imp.bug`, `/imp.refactor`, `/imp.hotfix`, `/imp.test`, maupun **prompt ad-hoc langsung** (tanpa command)
- Berlaku untuk SEMUA prompt yang menghasilkan perubahan kode, bukan hanya command `/imp.*`
- Hanya untuk perubahan **meaningful** — TIDAK perlu untuk fix typo, rename variabel, atau jalankan test saja
- Update tabel Perubahan dengan file baru/berubah
- Update section lain yang terdampak (Detail Teknis, Testing, Deployment, Catatan)

---

## Format Nama File

```
docs/devlogs/<YYYYMMDD>-<nama_branch>.md
```

- `YYYYMMDD` — tanggal pekerjaan dimulai (tahun 4 digit, bulan 2 digit, tanggal 2 digit)
- `nama_branch` — nama branch dengan `/` diganti `-`

Contoh:
```
docs/devlogs/20260306-feat-123-hari-libur.md
docs/devlogs/20260310-fix-456-pagination-bug.md
docs/devlogs/20260315-refactor-789-user-service.md
```

---

## Template

```markdown
# <Judul Pekerjaan>

**Branch:** `<nama_branch>`
**Tanggal:** <YYYY-MM-DD>
**Command:** `/imp.dev` | `/imp.bug` | `/imp.refactor` | `/imp.hotfix` | `/imp.test` | `prompt`
**Tiket:** <link atau ID tiket, jika ada>

---

## Ringkasan

<1-3 kalimat tentang apa yang dikerjakan dan kenapa>

## Konteks

- **Requirement:** <deskripsi singkat requirement dari tiket>
- **Acceptance Criteria:** <kriteria yang harus dipenuhi>

## Perubahan

| File | Status | Keterangan |
|------|--------|-----------|
| `path/to/file.py` | NEW | <deskripsi singkat> |
| `path/to/file.py` | UPDATE | <deskripsi singkat> |
| `path/to/file.py` | DELETE | <deskripsi singkat> |

## Detail Teknis

- **Arsitektur:** <pola arsitektur yang digunakan — MVC layer, service pattern, dll>
- **DB Changes:** <tabel baru, kolom baru, index, constraint — atau "Tidak ada">
- **API Changes:** <endpoint baru/berubah, request/response format — atau "Tidak ada">
- **Dependencies:** <package ditambah/dihapus/diupdate — atau "Tidak ada">

## Testing

- **Test Results:** <PASS/FAIL, jumlah test, coverage jika ada>
- **Edge Cases:** <skenario edge case yang sudah di-test>
- **Manual Test:** <hal yang perlu di-test manual, jika ada>

## Deployment

- **Migration:** <perintah migration yang perlu dijalankan — atau "Tidak ada">
- **Environment Variables:** <variabel baru yang perlu ditambahkan — atau "Tidak ada">
- **Config Changes:** <perubahan konfigurasi lain — atau "Tidak ada">

## Catatan

<Hal-hal yang perlu diketahui untuk maintenance di masa depan:
- Keputusan teknis yang diambil dan alasannya
- Limitasi atau known issues
- Dependensi dengan fitur/modul lain
- Hal yang perlu di-review manual>
```

---

## Aturan

1. **Cek file existing dulu** — sebelum membuat file baru, cek `docs/devlogs/` apakah sudah ada file yang mengandung nama branch aktif (cocokkan bagian `<nama_branch>` di nama file, abaikan tanggal). Jika sudah ada, **update file tersebut** — jangan buat file baru
2. **Dibuat saat prompt pertama yang mengubah kode selesai** pada branch, lalu **di-update setiap prompt berikutnya** yang mengubah kode
3. **Hanya untuk perubahan meaningful** — skip untuk fix typo, rename variabel, formatting, atau run test saja
4. **Ikut di-commit** bersama kode — menjadi bagian dari git history branch
5. **Kumulatif** — tabel Perubahan bertambah seiring pekerjaan, bukan di-reset
6. **Ringkas tapi informatif** — cukup untuk developer lain memahami konteks tanpa baca semua kode
7. **Section opsional boleh dihapus** jika tidak relevan (misal: bug fix kecil tidak perlu section Konteks dan Deployment lengkap)
8. **Isi "Tidak ada" atau "—"** untuk field yang tidak applicable, jangan biarkan placeholder
9. **Folder `docs/devlogs/` dibuat otomatis** jika belum ada

---

## Contoh

```markdown
# CRUD Kalender Hari Libur

**Branch:** `feat/123-hari-libur`
**Tanggal:** 2026-03-06
**Command:** `/imp.dev`
**Tiket:** https://gitlab.impstudio.id/project/issues/123

---

## Ringkasan

Menambahkan fitur CRUD Hari Libur di module pengaturan. Termasuk kalender visual 12 bulan dengan warna per jenis libur, tabel list, form create/edit, dan modal delete.

## Konteks

- **Requirement:** Admin bisa mengelola daftar hari libur (nasional, bersama, khusus) dengan tampilan kalender visual dan tabel list
- **Acceptance Criteria:** CRUD lengkap, kalender 12 bulan dengan warna per jenis, filter berdasarkan tahun, responsive mobile

## Perubahan

| File | Status | Keterangan |
|------|--------|-----------|
| `app/pengaturan/models/hari_libur.py` | NEW | Model HariLibur + JenisLibur choices |
| `app/pengaturan/forms/hari_libur.py` | NEW | HariLiburForm (ModelForm) |
| `app/pengaturan/services/hari_libur.py` | NEW | HariLiburService (CRUD + calendar data) |
| `app/pengaturan/views/hari_libur.py` | NEW | FBV: list, create, edit, delete |
| `app/pengaturan/urls/hari_libur.py` | NEW | URL patterns kalender-hari-libur/ |
| `app/pengaturan/templates/pengaturan/hari_libur/list.html` | NEW | Halaman utama + kalender + tabel |
| `app/pengaturan/templates/pengaturan/hari_libur/_table.html` | NEW | Partial tabel HTMX |
| `app/pengaturan/templates/pengaturan/hari_libur/_calendar.html` | NEW | Partial kalender visual |
| `app/pengaturan/templates/pengaturan/hari_libur/form.html` | NEW | Form shared create/edit |
| `app/pengaturan/templates/pengaturan/hari_libur/_delete_modal.html` | NEW | Modal konfirmasi delete |
| `app/pengaturan/models/__init__.py` | UPDATE | Export HariLibur |
| `app/pengaturan/urls/__init__.py` | UPDATE | Include hari_libur urls |

## Detail Teknis

- **Arsitektur:** FBV + Service layer pattern, semua operasi CRUD melalui HariLiburService
- **DB Changes:** Tabel baru `pengaturan_harilibur` — field: id, nama, tanggal (date), jenis (varchar choices: NASIONAL/BERSAMA/KHUSUS), keterangan (text, nullable), created_at, updated_at
- **API Changes:** Tidak ada (server-rendered dengan HTMX)
- **Dependencies:** Tidak ada

## Testing

- **Test Results:** 14 tests PASS — unit test service (8), view test (6)
- **Edge Cases:** Duplikasi tanggal dibolehkan, tahun kosong (belum ada data), tanggal di masa lalu
- **Manual Test:** Cek tampilan kalender di mobile (sliding per bulan), cek warna badge per jenis libur

## Deployment

- **Migration:** `uv run python manage.py migrate pengaturan` — 1 migration (create table pengaturan_harilibur)
- **Environment Variables:** Tidak ada
- **Config Changes:** Tidak ada

## Catatan

- Kalender visual menggunakan CSS grid 4x3 (desktop) dengan JS navigation per bulan (mobile)
- Warna badge: NASIONAL=error(merah), BERSAMA=warning(oranye), KHUSUS=info(biru)
- Hard delete (tanpa soft delete) sesuai requirement
- Duplikasi tanggal dibolehkan (tidak ada UniqueConstraint)
```
