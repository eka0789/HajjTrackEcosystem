# /imp.test — Test Coverage Command

Tambahkan test untuk: $ARGUMENTS

$ARGUMENTS bisa berupa:
- Nama file/module: tambah test untuk file tersebut
- Nama fungsi/class: tambah test untuk fungsi/class tersebut
- "coverage": analisis dan tambah test untuk area yang belum ter-cover
- Deskripsi umum: identifikasi dan test area yang relevan

## Fase 1 — Persiapan
1. Cek branch aktif dengan `git branch --show-current`
   → **WAJIB panggil tool `AskUserQuestion`** untuk tanya: mau kerja di branch mana?
     Opsi yang HARUS ditampilkan:
     - **Jika branch aktif BUKAN protected** (bukan main/master/develop): tampilkan opsi "Lanjut di branch `<nama-branch-aktif>`" sebagai opsi pertama
     - **Jika branch aktif ADALAH protected** (main/master/develop): JANGAN tampilkan opsi lanjut di branch tersebut
     - Selalu tampilkan 2-3 opsi nama branch baru berdasarkan $ARGUMENTS
     - Selalu tampilkan opsi worktree (Branch tab dan Worktree tab)

   → Format nama branch baru: `test/<id_tiket>-<deskripsi-singkat-kebab-case>`
     - id_tiket: dari URL atau ID tiket di $ARGUMENTS. **WAJIB: jika TIDAK ADA tiket ID, generate ID dengan format `R` + 4 digit angka random (1000-9999). Branch TANPA id_tiket = SALAH.**
     - Contoh dengan tiket: `test/123-order-service`, `test/4821-auth-views`
     - Contoh TANPA tiket (pakai random): `test/R5823-order-service`, `test/R3147-auth-views`

   → Jika user pilih lanjut di branch aktif: jalankan `git pull` lalu lanjut
   → Jika user pilih branch baru:
     - **WAJIB: jalankan `git pull` dulu** sebelum buat branch baru (agar branch berbasis kode terbaru)
     - Jika worktree: `git pull` lalu `git worktree add ../<nama-project>-<nama-branch-slash-jadi-dash> -b <nama-branch>`
     - Jika tidak: `git pull && git checkout -b <nama-branch>`
3. Baca CLAUDE.md untuk ingat konvensi project
4. Jalankan test suite yang ada → catat status (semua PASS?)

## Fase 2 — Analisis
5. Identifikasi kode yang perlu ditest berdasarkan $ARGUMENTS:
   - Jika file/module spesifik: baca file tersebut
   - Jika "coverage": scan codebase untuk file yang belum punya test
   - Jika deskripsi umum: grep dan identifikasi file relevan
6. Cek test yang sudah ada:
   - Apakah sudah ada test file untuk kode target?
   - Apa yang sudah ter-cover? Apa yang belum?
   - Cek factory/fixture existing yang bisa dipakai
7. **Jika $ARGUMENTS ambigu atau target > 3 file**:
   → Laporkan temuan ke user: file yang akan ditest, test cases yang direncanakan, factory/fixture yang perlu dibuat
   → WAJIB panggil tool `AskUserQuestion`: setuju dengan rencana? atau ada yang perlu disesuaikan?
   **Jika target jelas dan ≤ 3 file**: langsung eksekusi

## Fase 3 — Eksekusi
8. **Jika target > 3 file**: spawn agent `test-engineer`
   **Jika target ≤ 3 file**: tulis test langsung tanpa spawn agent
   → Load skill `testing-patterns`
   → Gunakan factory/fixture existing, buat baru jika belum ada
   → Ikuti pola Given-When-Then

## Fase 4 — Verifikasi
9. Jalankan test yang baru ditulis → semua harus PASS
10. Jalankan test suite lengkap → tidak ada regresi
11. Jalankan static analysis:
    - Linting: Python `uv run ruff check .` | PHP `./vendor/bin/pint --test` | TS `pnpm lint`
    → Perbaiki error pada file test yang diubah
12. Load skill `sop-devlog` dan tulis/update development log:
    → Buat atau update file `docs/devlogs/<YYYYMMDD>-<nama_branch>.md` sesuai format di skill
    → Fokus ke section Testing (test cases, coverage, edge cases)
    → Section Konteks, Detail Teknis, dan Deployment boleh dihapus jika hanya menambah test
    → File ini ikut di-commit bersama kode
13. **Auto-update CLAUDE.md** (incremental — gunakan `Edit`, JANGAN full regenerate):
    → **Cek mode Module Map dulu**: kalau CLAUDE.md pakai `@docs/claude/modules/<nama>.md` = **Mode Split** → edit file detail per-modul di `docs/claude/modules/<nama>.md`. Kalau listing inline di CLAUDE.md = **Mode Inline** → edit langsung di CLAUDE.md.
    → Update section **Module Map** (di file yang tepat sesuai mode) jika: menambah test utilities/fixtures reusable ke modul
    → Update section **Base Classes & Utilities** jika: menambah base test class atau test mixin baru
    → Update section **Perintah Penting** jika: mengubah test command atau test runner
    → Update section **Tech Stack / Core Libraries** jika: dependency test baru di-install (pytest plugin, testing library, dll)
    → Jika tidak ada perubahan di atas (biasanya untuk test): skip step ini
14. Commit dengan format: `test: <deskripsi singkat>`
    - JANGAN tambahkan `Co-Authored-By` di commit message
15. Buat ringkasan:
    - File test yang ditambahkan/diubah
    - Jumlah test cases (happy path, edge cases, error scenarios)
    - Factory/fixture baru yang dibuat
    - Area yang belum di-cover (jika ada)
