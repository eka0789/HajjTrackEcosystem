# /imp.refactor — Refactoring Command

Refactor kode berikut: $ARGUMENTS

## Fase 1 — Persiapan
1. Load skill `branch-setup` dan jalankan flow-nya dengan parameter:
   - **Tipe branch**: `refactor`
   - **Aturan lanjut di branch aktif**: boleh lanjut jika branch aktif BUKAN protected (bukan main/master/develop)
   - **Base branch**: current (branch aktif saat ini)
2. Baca CLAUDE.md untuk ingat konvensi project
3. Jalankan test suite → pastikan semua PASS sebelum mulai refactor

## Fase 2 — Analisis
4. Eksplorasi kode yang akan di-refactor:
   - Baca file-file yang disebutkan di $ARGUMENTS
   - Pahami fungsi dan tanggung jawab kode saat ini
   - Identifikasi caller/consumer dari kode yang akan diubah
   - Grep penggunaan di seluruh codebase
5. Identifikasi masalah yang perlu di-refactor:
   - Duplikasi kode
   - Fungsi/class terlalu besar (>30 baris fungsi, >400 baris file)
   - Naming yang tidak jelas
   - Tanggung jawab campur aduk (SRP violation)
   - Deep nesting (>4 level)
   - Code smells lainnya
6. **Flow Impact Analysis** (CLAUDE.md = peta navigasi, code = kebenaran):
   → **(A) Cek Kontradiksi Business Flow**:
     Navigasi: baca **business flow** dan **hub modules** di CLAUDE.md → identifikasi semua modul yang depend on target refactor
     Verifikasi: Read services.py modul terkait → cek apakah refactor (memecah service, menggabungkan method, mengubah return type) mengubah asumsi business logic. Refactor TIDAK boleh mengubah behavior
   → **(B) Cek Dampak Teknis**:
     Navigasi: dari CLAUDE.md **Module Map dependencies** → identifikasi callers/consumers yang terdampak (kalau butuh listing model/view/service detail dan Module Map pakai `@docs/claude/modules/<nama>.md`, follow `@import` ke file per-modul)
     Verifikasi: Read file spesifik yang teridentifikasi → cek signature, import, pemanggilan. Cek test existing yang memanggil fungsi yang akan diubah
     Grep hanya jika dependency belum ter-map di CLAUDE.md (misal: method dipakai di file yang belum tercantum di Module Map)
   → **Jika ada potensi dampak ke flow lain** (method dipanggil dari 5+ tempat, class di-import banyak file, atau business logic berubah implisit): panggil `AskUserQuestion` untuk konfirmasi, jelaskan scope dampak dan strategi mitigasi
   → Catat semua caller/consumer yang perlu di-update sebagai bagian dari plan
7. Masuk ke **plan mode** (`EnterPlanMode`) untuk merancang rencana refactor:
   → Tulis plan berisi: masalah yang ditemukan, strategi refactor, file yang akan diubah, dan validasi bahwa behavior tidak berubah
   → **Jika refactor > 3 file atau arsitektur berubah**: plan harus detail per-file, sertakan daftar caller/consumer yang perlu di-update dari step 6
   → **Jika refactor ≤ 3 file dan straightforward** (rename, extract, simplify): plan boleh ringkas
   → Plan ditampilkan ke user untuk di-review
8. **TUNGGU persetujuan user** (`ExitPlanMode`) sebelum lanjut ke eksekusi
   → Jika user minta perubahan: sesuaikan plan
   → Jika user setuju: lanjut ke Fase 3

## Fase 3 — Eksekusi & Review
9. **Jika refactor > 3 file**: spawn agent `refactor-engineer`
    **Jika refactor ≤ 3 file**: refactor langsung tanpa spawn agent
    → Ikuti aturan anti over-engineering di agent refactor-engineer
    → WAJIB: behavior harus tetap sama — refactor tidak boleh mengubah fungsionalitas
    → Jangan tambah fitur baru, jangan fix bug (kecuali ditemukan saat refactor)
10. Spawn agent `code-reviewer`:
    → Cek apakah refactor memperkenalkan issue baru atau over-engineering
    → Cek apakah behavior tetap sama (tidak ada perubahan fungsionalitas)
    → Jika ada CRITICAL: perbaiki (maks 1 iterasi tambahan)

## Fase 4 — Verifikasi
11. Jalankan test suite → semua harus PASS (test existing, BUKAN test baru)
    → Jika ada test FAIL: refactor mengubah behavior — perbaiki refactor, bukan test
12. Jalankan static analysis:
    - Linting: Python `uv run ruff check .` | PHP `./vendor/bin/pint --test` | TS `pnpm lint`
    - Type check: Python `uv run mypy .` (jika ada) | TS `pnpm type-check`
    → Perbaiki semua error sebelum lanjut
13. Load skill `render-chain-verification` dan jalankan (WAJIB jika refactor menyentuh view/controller, template/component, atau URL routing)
    → Refactor sering memecah view, rename template, atau pindah file — ini bisa break render chain
    → Jika refactor tidak menyentuh view/template: skip step ini
14. Load skill `sop-devlog` dan tulis/update development log:
    → Buat atau update file `docs/devlogs/<YYYYMMDD>-<nama_branch>.md` sesuai format di skill
    → Fokus ke section Detail Teknis (arsitektur sebelum vs sesudah refactor)
    → Section Konteks dan Deployment boleh dihapus jika tidak relevan
    → File ini ikut di-commit bersama kode
15. **Auto-update CLAUDE.md** (incremental — gunakan `Edit`, JANGAN full regenerate):
    → **Cek mode Module Map dulu**: kalau CLAUDE.md pakai `@docs/claude/modules/<nama>.md` = **Mode Split** → edit file detail per-modul di `docs/claude/modules/<nama>.md` (rename/hapus file kalau modul rename/dihapus, sync `@import` di CLAUDE.md). Kalau listing inline di CLAUDE.md = **Mode Inline** → edit langsung di CLAUDE.md.
    → Update section **Module Map** (di file yang tepat sesuai mode) jika: rename/pindah/hapus model/view/service/URL, reorganisasi modul, membuat library/package/utility baru, atau business flow berubah (flow + hub modules selalu di CLAUDE.md, bukan di file per-modul)
    → Update section **Shared UI Components** jika: rename/pindah shared components
    → Update section **Integration Points** jika: mengubah entry point navigasi
    → Update section **Base Classes & Utilities** jika: mengubah/menambah base class, mixin, atau utility
    → Update section **Template & Layout** jika: mengubah layout hierarchy atau blocks
    → Update section **Signals & Events** jika: refactor signal/event wiring
    → Update section **Tech Stack / Core Libraries** jika: dependency baru di-install (pip install, npm install, composer require, dll)
    → Update section **Struktur Direktori** jika: membuat/reorganisasi folder/struktur
    → Update section lain (API Patterns, Database Conventions, dll) jika relevan
    → Jika tidak ada perubahan di atas: skip step ini
16. Commit dengan format: `refactor: <deskripsi singkat>`
    - JANGAN tambahkan `Co-Authored-By` di commit message
17. Buat ringkasan:
    - Apa yang di-refactor dan kenapa
    - File yang diubah
    - Apakah ada perubahan yang perlu diperhatikan oleh tim
