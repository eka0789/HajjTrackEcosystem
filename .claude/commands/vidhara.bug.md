# /imp.bug — Bug Investigation Command

Investigasi dan perbaiki bug berikut: $ARGUMENTS

## Fase 1 — Persiapan
1. Load skill `branch-setup` dan jalankan flow-nya dengan parameter:
   - **Tipe branch**: `fix`
   - **Aturan lanjut di branch aktif**: boleh lanjut jika branch aktif BUKAN protected (bukan main/master/develop)
   - **Base branch**: current (branch aktif saat ini)
2. Baca CLAUDE.md untuk ingat konvensi project

## Fase 2 — Reproduksi
3. Pahami laporan bug dari $ARGUMENTS:
   - Apa expected behavior?
   - Apa actual behavior?
   - Langkah reproduksi (jika diberikan)
4. Cari bukti di codebase:
   - Grep error message atau keyword dari laporan bug
   - Cek log files jika ada
   - Cek test yang related — apakah ada test yang harusnya catch bug ini tapi tidak?
5. Reproduksi bug:
   - Jalankan test case yang related
   - Jika belum ada test: tulis test yang mereproduksi bug (test harus FAIL)
   - Test harus data-independent — gunakan fixture/factory, jangan bergantung pada data existing di DB
   → Jika tidak bisa direproduksi: laporkan ke user dengan detail apa yang sudah dicoba

## Fase 3 — Investigasi & Perbaikan

**Jika bug sederhana** (root cause jelas dari $ARGUMENTS, fix ≤ 3 file):
6. Investigasi langsung (tanpa spawn agent):
   → Trace alur kode, identifikasi root cause
   → **Flow Impact Analysis** (CLAUDE.md = peta navigasi, code = kebenaran):
     - **(A) Cek Kontradiksi Business Flow**:
       Navigasi: baca **business flow** dan **hub modules** di CLAUDE.md → identifikasi modul terkait
       Verifikasi: Read services.py/models.py modul yang teridentifikasi → cek constraint aktual
     - **(B) Cek Dampak Teknis**:
       Navigasi: dari CLAUDE.md **Module Map dependencies** + **Signals & Events** → identifikasi file terdampak (kalau butuh listing model/view/service detail dan Module Map pakai `@docs/claude/modules/<nama>.md`, follow `@import` ke file per-modul)
       Verifikasi: Read file spesifik yang teridentifikasi. Grep hanya jika dependency belum ter-map di CLAUDE.md
   → **Jika ada potensi dampak atau kontradiksi**: panggil `AskUserQuestion` untuk konfirmasi, jelaskan flow mana yang mungkin terdampak dan bagaimana
   → Perbaiki langsung — fix minimal, hanya root cause
   → Pastikan test yang ditulis di Fase 2 sekarang PASS
   → Tulis test edge case tambahan jika perlu
   → Lanjut ke Fase 4

**Jika bug kompleks** (root cause tidak jelas, multi-file, atau dampak luas):
6. **Flow Impact Analysis** (CLAUDE.md = peta navigasi, code = kebenaran) — jalankan SEBELUM spawn agent:
   → **(A) Cek Kontradiksi Business Flow**:
     Navigasi: baca **business flow** dan **hub modules** di CLAUDE.md → identifikasi modul terkait
     Verifikasi: Read services.py/models.py modul yang teridentifikasi → cek constraint dan flow aktual
   → **(B) Cek Dampak Teknis**:
     Navigasi: dari CLAUDE.md **Module Map dependencies** + **Signals & Events** → identifikasi file terdampak (kalau butuh listing model/view/service detail dan Module Map pakai `@docs/claude/modules/<nama>.md`, follow `@import` ke file per-modul)
     Verifikasi: Read file spesifik yang teridentifikasi. Grep hanya jika dependency belum ter-map di CLAUDE.md
   → **Jika ada potensi dampak atau kontradiksi**: panggil `AskUserQuestion` untuk konfirmasi sebelum lanjut, jelaskan flow mana yang mungkin terdampak dan opsi mitigasi
   → Catat hasil analisis dampak untuk disertakan di plan
7. Spawn agent `bug-investigator`:
   → Load skill `debugging-patterns`
   → Trace alur kode dari input sampai titik error
   → Trace data flow jika bug terkait data (sumber → transformasi → output)
   → Identifikasi root cause (bukan hanya symptom)
   → Cek apakah bug juga terjadi di tempat lain (grep pattern yang sama)
8. Laporkan temuan ke user:
   - Root cause, file dan baris yang bermasalah, dampak, solusi yang diusulkan
9. Masuk ke **plan mode** (`EnterPlanMode`) untuk merancang rencana perbaikan:
   → Tulis plan berisi: root cause, solusi, file yang akan diubah, dan test plan
   → Plan ditampilkan ke user untuk di-review
10. **TUNGGU persetujuan user** (`ExitPlanMode`) sebelum lanjut ke perbaikan
    → Jika user minta perubahan: sesuaikan plan
    → Jika user setuju: lanjut eksekusi
11. Perbaiki bug sesuai plan yang disetujui:
   - Spawn agent yang sesuai berdasarkan tipe file (jika fix > 3 file):
     - File Python/Django → `django-engineer` atau `python-engineer`
     - File PHP/Laravel → `laravel-engineer` atau `php-engineer`
     - File TS/TSX/React → `frontend-engineer`
     - File HTMX template → `htmx-engineer`
   - Jika fix ≤ 3 file: edit langsung tanpa spawn agent
   - Fix harus minimal — hanya perbaiki root cause, jangan refactor sekalian
   - Pastikan test yang ditulis di Fase 2 sekarang PASS
   - Tulis test edge case tambahan jika perlu

## Fase 4 — Verifikasi
12. Jalankan test suite → semua harus PASS (termasuk test baru)
13. Jalankan static analysis:
    - Linting: Python `uv run ruff check .` | PHP `./vendor/bin/pint --test` | TS `pnpm lint`
    - Type check: Python `uv run mypy .` (jika ada) | TS `pnpm type-check`
    → Perbaiki semua error sebelum lanjut
14. Load skill `render-chain-verification` dan jalankan (WAJIB jika fix menyentuh view/controller, template/component, atau URL routing)
    → Jika fix tidak menyentuh view/template/URL: skip step ini
15. Cek regresi: apakah fix ini bisa merusak fitur lain?
    - Grep semua caller/penggunaan dari kode yang diubah
    - Pastikan tidak ada side effect
16. Load skill `sop-devlog` dan tulis/update development log:
    → Buat atau update file `docs/devlogs/<YYYYMMDD>-<nama_branch>.md` sesuai format di skill
    → Section Konteks dan Deployment boleh dihapus jika tidak relevan untuk bug fix
    → File ini ikut di-commit bersama kode
17. **Auto-update CLAUDE.md** (incremental — gunakan `Edit`, JANGAN full regenerate):
    → **Cek mode Module Map dulu**: kalau CLAUDE.md pakai `@docs/claude/modules/<nama>.md` = **Mode Split** → edit file detail per-modul di `docs/claude/modules/<nama>.md`. Kalau listing inline di CLAUDE.md = **Mode Inline** → edit langsung di CLAUDE.md.
    → Update section **Module Map** (di file yang tepat sesuai mode) jika: menambah model/view/service/URL baru, membuat modul/library/package baru, atau business flow berubah (flow + hub modules selalu di CLAUDE.md, bukan di file per-modul)
    → Update section **Shared UI Components** jika: menambah komponen UI reusable baru
    → Update section **Signals & Events** jika: menambah/mengubah signal, event, atau observer
    → Update section **API Patterns** jika: mengubah response format atau pagination
    → Update section **Base Classes & Utilities** jika: menambah base class atau mixin baru
    → Update section **Tech Stack / Core Libraries** jika: dependency baru di-install (pip install, npm install, composer require, dll)
    → Update section **Struktur Direktori** jika: membuat folder/struktur baru
    → Update section lain (Template & Layout, Database Conventions, dll) jika relevan
    → Jika tidak ada perubahan di atas (biasanya untuk bug fix): skip step ini
18. Commit dengan format: `fix: <deskripsi singkat bug>`
    - JANGAN tambahkan `Co-Authored-By` di commit message
19. Buat ringkasan:
    - Root cause bug
    - Apa yang diperbaiki
    - File yang diubah
    - Test yang ditambahkan
    - Apakah ada area lain yang perlu dicek manual
