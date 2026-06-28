# /imp.hotfix — Hotfix Command

Perbaiki masalah production berikut: $ARGUMENTS

Hotfix adalah perbaikan darurat untuk masalah di production. Workflow ini lebih cepat dari /imp.bug — fokus pada fix cepat dan aman, bukan investigasi mendalam.

## Fase 1 — Persiapan
1. Load skill `branch-setup` dan jalankan flow-nya dengan parameter:
   - **Tipe branch**: `hotfix`
   - **Aturan lanjut di branch aktif**: boleh lanjut HANYA jika branch aktif sudah branch hotfix
   - **Base branch**: `main` (hotfix WAJIB dari main/master)
2. Baca CLAUDE.md untuk ingat konvensi project

## Fase 2 — Identifikasi Cepat
3. Pahami masalah dari $ARGUMENTS:
   - Apa yang rusak di production?
   - Apa dampaknya ke user?
   - Apakah ada error log atau stack trace?
4. Cari lokasi masalah:
   - Grep error message atau keyword
   - Cek file yang paling mungkin terkait
   - Identifikasi root cause secepat mungkin
   → Jika root cause tidak jelas dalam waktu singkat: rekomendasikan user untuk pakai `/imp.bug` untuk investigasi mendalam
5. **Flow Impact Analysis** (hotfix = production, harus extra hati-hati — CLAUDE.md = peta, code = kebenaran):
   → **(A) Cek Kontradiksi Business Flow**:
     Navigasi: baca **business flow** dan **hub modules** di CLAUDE.md → identifikasi semua modul terkait
     Verifikasi: Read services.py/models.py modul yang teridentifikasi → cek constraint, validasi, state transition aktual
     Hotfix yang mengubah validasi/constraint/status flow bisa menyebabkan cascading failure di production
   → **(B) Cek Dampak Teknis**:
     Navigasi: dari CLAUDE.md **Module Map dependencies** + **Signals & Events** → identifikasi semua file terdampak (kalau butuh listing model/view/service detail dan Module Map pakai `@docs/claude/modules/<nama>.md`, follow `@import` ke file per-modul)
     Verifikasi: Read file spesifik yang teridentifikasi — fix di production TIDAK BOLEH break flow lain
     Grep hanya jika dependency belum ter-map di CLAUDE.md
   → **Jika ada potensi dampak atau kontradiksi**: WAJIB panggil `AskUserQuestion` untuk konfirmasi, jelaskan risiko dan opsi (fix aman vs fix ideal)
   → Jika tidak ada dampak: lanjut
6. **Plan berdasarkan ukuran fix**:
   → **Jika fix ≤ 3 file dan root cause jelas**: skip plan mode formal, langsung fix dengan catatan singkat (root cause + solusi) ke user
   → **Jika fix > 3 file atau dampak luas**: masuk ke **plan mode** (`EnterPlanMode`):
     - Tulis plan singkat: root cause, solusi yang dipilih (paling aman), file yang akan diubah
     - Plan ditampilkan ke user untuk di-review
     - **TUNGGU persetujuan user** (`ExitPlanMode`) sebelum lanjut ke fix

## Fase 3 — Fix
7. Perbaiki masalah:
   - Fix harus **minimal dan aman** — hanya perbaiki yang rusak
   - DILARANG refactor, DILARANG tambah fitur, DILARANG ubah kode yang tidak terkait
   - Jika ada multiple solusi: pilih yang paling aman (least risky), bukan yang paling bersih
8. Tulis test yang memastikan fix bekerja:
   - **Jika fix > 3 file**: spawn `test-engineer`
   - **Jika fix ≤ 3 file**: tulis test langsung tanpa spawn agent
   - Test harus data-independent — gunakan fixture/factory
   - Minimal 1 test yang mereproduksi masalah dan membuktikan fix

## Fase 4 — Verifikasi
9. Jalankan test suite → semua harus PASS
    → Jika ada test FAIL yang tidak terkait hotfix: catat tapi jangan blokir
10. Jalankan static analysis:
    - Linting: Python `uv run ruff check .` | PHP `./vendor/bin/pint --test` | TS `pnpm lint`
    - Type check: Python `uv run mypy .` (jika ada) | TS `pnpm type-check`
    → Perbaiki error pada file yang diubah saja
11. Load skill `render-chain-verification` dan jalankan (WAJIB jika hotfix menyentuh view/controller, template/component, atau URL routing)
    → Hotfix = production fix, render chain HARUS valid
    → **Jika ditemukan masalah**: perbaiki SEBELUM lanjut — hotfix yang break tampilan di production = lebih buruk dari bug aslinya
    → **Jika hotfix tidak menyentuh view/template/component**: skip step ini
12. Cek regresi cepat:
    - Grep semua caller dari kode yang diubah
    - Pastikan tidak ada side effect yang jelas

## Fase 5 — Commit & Ringkasan
13. Load skill `sop-devlog` dan tulis/update development log:
    → Buat atau update file `docs/devlogs/<YYYYMMDD>-<nama_branch>.md` sesuai format di skill
    → Section Deployment WAJIB diisi (hotfix = production fix, deployment info penting)
    → Section Konteks boleh ringkas
    → File ini ikut di-commit bersama kode
14. **Auto-update CLAUDE.md** (incremental — gunakan `Edit`, JANGAN full regenerate):
    → **Cek mode Module Map dulu**: kalau CLAUDE.md pakai `@docs/claude/modules/<nama>.md` = **Mode Split** → edit file detail per-modul di `docs/claude/modules/<nama>.md`. Kalau listing inline di CLAUDE.md = **Mode Inline** → edit langsung di CLAUDE.md.
    → Update section **Module Map** (di file yang tepat sesuai mode) jika: menambah model/view/service/URL baru, membuat modul/library/package baru, atau business flow berubah (flow + hub modules selalu di CLAUDE.md, bukan di file per-modul)
    → Update section **Shared UI Components** jika: menambah komponen UI reusable baru
    → Update section **Signals & Events** jika: menambah/mengubah signal, event, atau observer
    → Update section **API Patterns** jika: mengubah response format atau pagination
    → Update section **Base Classes & Utilities** jika: menambah base class atau mixin baru
    → Update section **Tech Stack / Core Libraries** jika: dependency baru di-install (pip install, npm install, composer require, dll)
    → Update section **Struktur Direktori** jika: membuat folder/struktur baru
    → Update section lain (Template & Layout, Database Conventions, dll) jika relevan
    → Jika tidak ada perubahan di atas (biasanya untuk hotfix): skip step ini
15. Commit dengan format: `fix: <deskripsi singkat masalah>`
    - JANGAN tambahkan `Co-Authored-By` di commit message
16. Buat ringkasan:
    - Masalah yang terjadi di production
    - Root cause (singkat)
    - Apa yang diperbaiki
    - File yang diubah
    - Test yang ditambahkan
    - Langkah deploy (jika ada yang perlu dilakukan manual)
    - Apakah perlu follow-up dengan `/imp.bug` atau `/imp.refactor` setelah hotfix
