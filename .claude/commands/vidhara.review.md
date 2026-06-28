# /imp.review — Code Review Command

Review kode berikut: $ARGUMENTS

$ARGUMENTS bisa berupa:
- Nama branch: review perubahan di branch tersebut vs base branch
- URL MR/PR: review merge request tersebut
- Nama file: review file tertentu
- Kosong: review perubahan di branch aktif vs base branch (main/master/develop)

## Fase 1 — Persiapan
1. Tentukan scope review:
   - Jika $ARGUMENTS adalah branch: `git diff main...<branch>` atau `git diff develop...<branch>`
   - Jika $ARGUMENTS adalah URL MR/PR: ambil info dari URL
   - Jika $ARGUMENTS adalah file: review file tersebut
   - Jika kosong: `git diff main...HEAD` (perubahan di branch aktif)
2. Baca CLAUDE.md untuk ingat konvensi project
3. List semua file yang berubah dan pahami konteksnya

## Fase 2 — Review
4. Spawn agent `code-reviewer`:
   → Load semua checklist review (security, performance, code quality, dll)
   → Review setiap file yang berubah
   → Perhatikan konteks: pahami tujuan perubahan sebelum review

## Fase 3 — Verifikasi Otomatis
5. Jalankan test suite → catat hasilnya (PASS/FAIL)
6. Jalankan static analysis:
   - Linting: Python `uv run ruff check .` | PHP `./vendor/bin/pint --test` | TS `pnpm lint`
   - Type check: Python `uv run mypy .` (jika ada) | TS `pnpm type-check`
   → Catat semua error/warning

## Fase 4 — Laporan Review
7. Buat laporan review dengan format:

```
## Code Review Report

### Scope
- Branch/MR: [nama]
- File yang di-review: [jumlah] file
- Total perubahan: +[additions] -[deletions]

### Hasil Review

#### CRITICAL (harus diperbaiki sebelum merge)
- [issue]: [file:baris] — [penjelasan dan solusi]

#### WARNING (sebaiknya diperbaiki)
- [issue]: [file:baris] — [penjelasan]

#### SUGGESTION (opsional, nice to have)
- [saran]: [penjelasan]

### Hasil Verifikasi Otomatis
- Test suite: [PASS/FAIL — detail jika fail]
- Linting: [PASS/jumlah error]
- Type check: [PASS/jumlah error]

### Kesimpulan
- [ ] Approved — siap merge
- [ ] Approved with notes — bisa merge setelah perbaiki WARNING
- [ ] Changes requested — harus perbaiki CRITICAL dulu
```
