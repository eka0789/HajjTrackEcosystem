# /imp.qa — Quality Assurance Command

Test fitur berikut dari perspektif user: $ARGUMENTS

> **Catatan**: Command ini berperan sebagai QA Engineer — fokus pada behavioral testing dan validasi end-to-end.
> Command ini **read-only**: tidak membuat branch, tidak commit, tidak menulis devlog. Output hanya berupa laporan QA.
> Untuk code quality review, gunakan agent `code-reviewer`. Untuk static analysis (lint, type-check), lihat `/imp.dev` fase 6.

## Fase 1 — Persiapan & Scope
1. Baca CLAUDE.md untuk pahami konvensi project
2. Identifikasi stack yang digunakan (Django/Laravel/Next.js)
3. Identifikasi fitur/flow yang akan di-test berdasarkan $ARGUMENTS
4. Baca kode terkait: routes, views/controllers, models, services, templates/components
   → Pahami expected behavior sebelum mulai testing
5. **Tentukan scope QA** berdasarkan kompleksitas fitur:
   → **Full** (fitur CRUD, multi-endpoint, melibatkan relasi DB): jalankan Fase 2 + 3 + 4 + 5 + 6
   → **Light** (fitur read-only, single endpoint, UI statis): jalankan Fase 2 + 3 + 6 saja (skip Fase 4 & 5)

## Fase 2 — Jalankan Test Suite Existing
Jalankan semua test yang sudah ada:
- Django: `uv run pytest --tb=short -v`
- Laravel: `php artisan test --parallel`
- Frontend: `pnpm test --coverage`
→ Tampilkan hasil: berapa pass, fail, coverage %
→ Jika ada test FAIL, catat dan lanjutkan (akan dilaporkan di akhir)

## Fase 3 — E2E Flow Testing
Test happy path dari fitur yang diminta di $ARGUMENTS. Untuk setiap flow:

**Backend (Django/Laravel):**
- Gunakan test client bawaan framework untuk simulasi request lengkap
- Test full cycle: request → auth check → validation → business logic → database → response

**API Endpoint:**
- Hit setiap endpoint terkait via test client atau `curl`
- Validasi: status code, response structure, data yang dikembalikan

**Frontend (React/Next.js):**
- Jalankan existing E2E test jika ada: `pnpm exec playwright test` atau `pnpm test:e2e`
- Jika tidak ada E2E test dan flow cukup kritikal: tulis test baru untuk flow utama

## Fase 4 — Edge Case & Error Handling (skip jika scope Light)
Test skenario negatif untuk setiap endpoint/fitur:
- **Invalid input**: kirim data kosong, tipe salah, melebihi batas
- **Unauthorized**: akses tanpa login, akses resource milik user lain
- **Not found**: akses ID yang tidak ada
- **Duplicate**: create data yang sudah ada (jika ada unique constraint)
- **Boundary**: pagination halaman terakhir, list kosong, input di batas maksimum

Untuk setiap skenario, validasi:
- Status code yang benar (400, 401, 403, 404, 409, dll)
- Error message yang informatif dan user-friendly
- Tidak ada data yang berubah (operasi gagal tidak boleh half-commit)

## Fase 5 — Data Integrity (skip jika scope Light)
Verifikasi bahwa operasi CRUD benar-benar konsisten:
- **Create**: data tersimpan di database dengan nilai yang benar
- **Update**: hanya field yang diubah yang berubah, field lain tetap
- **Delete**: soft delete → record masih ada tapi `deleted_at` terisi; hard delete → record hilang
- **Relasi**: foreign key intact, cascade delete/update bekerja sesuai ekspektasi

## Fase 6 — Laporan QA
Buat laporan dalam format:

```
## QA Report: [nama fitur]

### Scope: [Full / Light]

### Test Suite Existing
✅ X pass, Y fail (coverage Z%)

### E2E Flow Testing
| # | Flow / Skenario                | Status | Catatan |
|---|--------------------------------|--------|---------|
| 1 | [deskripsi flow]               | PASS   |         |
| 2 | [deskripsi flow]               | FAIL   | [detail]|

### Edge Case & Error Handling (jika Full)
| # | Skenario                       | Expected        | Actual          | Status |
|---|--------------------------------|-----------------|-----------------|--------|
| 1 | [skenario negatif]             | [expected]      | [actual]        | PASS   |

### Data Integrity (jika Full)
✅ / ❌ [hasil cek per item]

### Ringkasan
- **Total test**: X skenario
- **Pass**: Y
- **Fail**: Z
- **Rekomendasi**: [list perbaikan yang perlu dilakukan]
```

→ Jika ada FAIL, jelaskan langkah reproduksi dan expected vs actual behavior.
→ Jika semua PASS, konfirmasi bahwa fitur siap untuk di-review oleh `code-reviewer`.
