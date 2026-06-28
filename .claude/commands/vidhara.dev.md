# /imp.dev — Development Command

Kamu akan mengerjakan task berikut: $ARGUMENTS

## Fase 1 — Persiapan (jalankan berurutan)
1. **Guard input**: Jika $ARGUMENTS kosong → **STOP**, minta user mendeskripsikan task yang ingin dikerjakan via `AskUserQuestion`
2. Load skill `branch-setup` dan jalankan flow-nya dengan parameter:
   - **Tipe branch**: sesuai conventional commits (`feat`, `fix`, `docs`, `refactor`, `test`, `chore` — tentukan dari $ARGUMENTS)
   - **Aturan lanjut di branch aktif**: boleh lanjut jika branch aktif BUKAN protected (bukan main/master/develop/staging, atau branch lain yang didefinisikan protected di CLAUDE.md)
   - **Base branch**: current (branch aktif saat ini)
3. Baca CLAUDE.md untuk ingat konvensi project
4. **Establish baseline** (conditional):
   - Jika task melibatkan perubahan model/service/core logic: jalankan full test suite
   - Jika task hanya UI/template/styling: jalankan test terkait modul saja (jika ada)
   - Jika task trivial (≤ 2 file, no logic change): skip baseline, catat
   - Test suite: Django `uv run pytest` | Laravel `php artisan test` | Frontend `pnpm test`
   → Jika FAIL: catat test mana yang fail DAN jumlahnya (ini baseline, bukan blocker)
   → Jika PASS: lanjut
   → Jika test suite belum ada atau tidak ditemukan: catat bahwa baseline tidak dapat diestablish, lanjut

## Fase 2 — Identifikasi & Analisis
5. Analisis $ARGUMENTS:
   - Apakah menyangkut **auth / security / login / register / MFA / JWT / password**?
     → Jika ya: tandai sebagai **security-sensitive task** (agent akan load skill `security-auth-checklist`)
   - Tentukan agent berdasarkan stack:
     - Apakah task **backend Django**? → `django-engineer`
     - Apakah task **backend Laravel**? → `laravel-engineer`
     - Apakah task **backend Python** (non-Django)? → `python-engineer`
     - Apakah task **backend PHP** (non-Laravel)? → `php-engineer`
     - Apakah task **frontend Capacitor/mobile**? → `capacitor-engineer`
       (gunakan `capacitor-engineer` jika project punya `capacitor.config.ts`)
     - Apakah task **frontend React/Next.js**? → `frontend-engineer`
     - Apakah task **frontend HTMX template**? → `htmx-engineer`
     - Apakah task melibatkan **backend + frontend**? → kedua agent, dengan aturan koordinasi:
       1. **Backend DULUAN** — definisikan API endpoint, response format, dan URL patterns
       2. **Frontend SETELAHNYA** — konsumsi API/URL yang sudah didefinisikan backend
       3. Komunikasi via plan: section API contract harus jelas sebelum eksekusi
6. **Tentukan path berdasarkan kompleksitas task**:
   → **Fast path** (≤ 2 file, straightforward, no DB/schema change, no library baru):
     - Skip step 8 (research)
     - Skip step 9-12 (sop-plan + plan mode formal) — TIDAK pakai `EnterPlanMode`
     - Skip step 16 (refactor cycle di quality check)
     - **Persetujuan WAJIB**: tampilkan plan ringkas (daftar file + perubahan yang akan dilakukan) ke user via `AskUserQuestion`, **TUNGGU persetujuan** sebelum eksekusi — DILARANG langsung implementasi tanpa persetujuan
     - Alur: eksplorasi → plan ringkas → **persetujuan user** → implementasi → test → commit
   → **Standard path** (3-5 file, logic moderat): workflow lengkap step 7-24
   → **Full path** (6+ file, arsitektur baru, integrasi): workflow lengkap + research wajib + refactor cycle
7. **Eksplorasi & Analisis Dampak** (gabungan — jalankan bersamaan):

   **A. Eksplorasi codebase (TARGETED — gunakan CLAUDE.md):**
   - Dari CLAUDE.md section **Module Map**: identifikasi modul mana yang terkait task, baca HANYA file spesifik yang relevan — path sudah tersedia, JANGAN grep/glob eksplorasi acak. Kalau Module Map pakai `@docs/claude/modules/<nama>.md` (Mode Split), follow `@import` ke file detail untuk dapat listing model/view/service/URL.
   - Dari CLAUDE.md section **Shared UI Components**: cek komponen UI yang bisa di-reuse — JANGAN cari ulang manual
   - Dari CLAUDE.md section **Integration Points**: identifikasi dimana fitur baru harus terhubung — **fitur baru yang tidak terhubung ke navigasi existing = TIDAK LENGKAP**
   - **Jika task melibatkan UI** (halaman baru, form, tabel, dll): baca **1 halaman existing yang paling mirip** dari modul lain sebagai referensi pola dan style (layout, filter, tombol, urutan elemen) — gunakan Module Map untuk cari halaman serupa, lalu Read template-nya
   - **Hanya jika CLAUDE.md tidak mencakup area task** (modul/komponen belum ter-map): lakukan eksplorasi targeted (maksimal 3 tool calls tambahan)
   - Catat dependency dan constraint
   - **DILARANG membuat komponen UI atau fungsi baru jika sudah ada yang serupa** (cek Module Map + Shared UI Components dulu)

   **B. Cek Kontradiksi Business Flow** (WAJIB untuk SEMUA task termasuk fitur baru):
   - **Navigasi dari CLAUDE.md** (identifikasi MODUL MANA yang perlu dicek):
     - Baca **business flow description** di Module Map → identifikasi modul terkait dan dependensinya
     - Baca **hub modules** — apakah task menyentuh hub? Jika ya, cek semua modul yang depend on hub
   - **Verifikasi dari code** (WAJIB — baca actual code modul yang teridentifikasi):
     - Read services.py modul terkait → verifikasi flow aktual: validasi, state machine, constraint
     - Read model constraints → `UniqueConstraint`, `CheckConstraint`, `clean()`, `save()` override
     - Bandingkan code aktual dengan flow di CLAUDE.md — **CLAUDE.md adalah peta, code adalah kebenaran**
   → **Jika ditemukan kontradiksi**: WAJIB panggil `AskUserQuestion`, jelaskan flow yang berkontradiksi, konsekuensi, dan opsi (sesuaikan task, ubah flow existing, atau tambah kondisi/guard)

   **C. Cek Dampak Teknis** (WAJIB jika task menyentuh file existing):
   - **Navigasi dari CLAUDE.md** (identifikasi FILE MANA yang perlu dicek):
     - Dari **hub modules**: identifikasi modul mana yang terdampak
     - Dari **Module Map dependencies**: cek reverse — modul mana yang depend on modul yang diubah
     - Dari **Signals & Events**: cek apakah ada hidden side effects pada model yang diubah
     - Dari **Auth & Session**: cek apakah ada middleware/permission yang terdampak
   - **Verifikasi dari code** (WAJIB — baca file spesifik yang teridentifikasi):
     - Read file yang terdampak (path sudah tau dari Module Map — JANGAN grep acak)
     - Verifikasi URL patterns, imports, callers di file yang sudah diidentifikasi
   - **Grep hanya jika** dependensi belum ter-map di CLAUDE.md:
     - grep caller/usage untuk method yang TIDAK tercantum di Module Map
     - grep template includes untuk shared component yang belum terdokumentasi
   → **Jika ditemukan potensi bentrok**: WAJIB panggil `AskUserQuestion` untuk konfirmasi

   → **Jika tidak ada kontradiksi maupun bentrok (B dan C)**: lanjut tanpa konfirmasi
   → Catat hasil analisis ini untuk ditulis di plan (section Analisis Dampak)

8. **Research & riset eksternal** (skip untuk fast path — hanya jika SALAH SATU terpenuhi):
   → Task melibatkan library/API yang BELUM ada di project
   → Task butuh pattern/algorithm yang tidak familiar
   → Task melibatkan keputusan arsitektur baru
   → **Skip jika**: CRUD standar, tambah field, extend pola existing, atau task ≤ 2 file

   Jika research dijalankan:
   - **Web search** — cari dokumentasi resmi, best practice, dan pattern terkait task:
     → Gunakan `WebSearch` untuk cari: "<keyword task> best practice <framework>", "<keyword> official documentation"
   - **Evaluasi library** — jika task melibatkan fitur yang mungkin butuh package baru:
     → **Cek apakah project sudah punya library serupa** di package.json/pyproject.toml — JANGAN tambah library duplikat
     → Cek apakah framework sudah punya solusi built-in sebelum tambah dependency
     → Cari dan bandingkan library alternatif (popularitas, maintenance, ukuran, kompatibilitas, **license**)
     → **Cek license** — GPL/AGPL TIDAK BOLEH dipakai di project proprietary
   - **Fetch contoh kode** — ambil contoh implementasi dari sumber terpercaya:
     → `WebFetch` dokumentasi resmi library/framework untuk pattern yang relevan
     → Prioritas sumber: dokumentasi resmi > repo open source terkenal > blog teknis
   - **Rangkuman research** — tulis ringkasan temuan sebelum masuk plan:
     → Best practice, library rekomendasi (beserta license), pattern yang diadopsi, anti-pattern
   → **Jika web search/fetch tidak tersedia atau gagal**: lanjutkan berdasarkan knowledge existing, tandai di rangkuman bahwa riset eksternal tidak dilakukan

## Fase 3 — Plan (skip untuk fast path, WAJIB untuk standard/full path)
9. Load skill `sop-plan` sebagai referensi format implementation plan
10. Tentukan **level plan** berdasarkan kompleksitas task (lihat tabel Level Plan di skill `sop-plan`):
    → **Lengkap**: fitur CRUD baru, halaman baru, integrasi, perubahan DB schema, 5+ file
      → Load juga skill `sop-plan-lengkap` untuk template semua section dan contoh
      → Tulis plan dengan semua section WAJIB (termasuk Layout Tampilan jika task melibatkan UI)
    → **Ringkas**: tambah field, tambah endpoint, 2-4 file, perubahan terbatas
      → Cukup `sop-plan` saja (tidak perlu load `sop-plan-lengkap`)
      → Tulis plan dengan File Changes + section yang relevan saja (tambah Layout Tampilan jika task melibatkan UI)
11. Masuk ke **plan mode** (`EnterPlanMode`) untuk merancang implementation plan
    → Gunakan temuan research dari step 8 dan analisis dampak dari step 7 sebagai dasar plan
    → Explore codebase terlebih dahulu untuk memastikan plan konsisten dengan convention yang sudah ada
    → **Jika ada temuan dampak dari step 7**: WAJIB sertakan section **Analisis Dampak** di plan (lihat format di skill `sop-plan`)
    → **Jika task melibatkan UI** (halaman baru maupun modifikasi halaman existing): WAJIB sertakan section **Layout Tampilan** berupa ASCII wireframe (desktop + mobile). Halaman baru ditandai `[NEW]`, halaman existing yang dimodifikasi ditandai `[UPDATE]` dengan flag `(NEW)` pada setiap elemen baru. Lihat format di skill `sop-plan` section 5
    → Plan ditampilkan ke user untuk di-review
12. **TUNGGU persetujuan user** (`ExitPlanMode`) sebelum lanjut ke eksekusi
    → Jika user minta perubahan: sesuaikan plan — gunakan temuan research yang sudah ada, JANGAN ulangi WebSearch
    → Jika user setuju: lanjut ke Fase 4

## Fase 4 — Eksekusi (proporsional)
13. Eksekusi berdasarkan plan yang disetujui:
    → **Jika perubahan ≤ 3 file dan straightforward**: implementasi langsung tanpa spawn agent
    → **Jika perubahan > 3 file atau ada logic kompleks**: spawn agent yang relevan dari step 5
14. Aturan implementasi (berlaku baik langsung maupun via agent):
    - Ikuti konvensi di CLAUDE.md
    - Ikuti plan yang sudah disetujui — jangan menyimpang
    - **File existing (UPDATE)**: WAJIB `Read` dulu, gunakan `Edit` (patch targeted) — JANGAN `Write` (replace seluruh file). JANGAN hapus fungsi/method/import yang sudah ada kecuali diminta di plan
    - **File baru (NEW)**: boleh gunakan `Write`
    - Buat unit test untuk setiap fungsi baru
    - Tambahkan docstring / komentar untuk logika kompleks
    → **Jika task kompleks (5+ file, logic bisnis baru)**: spawn `test-engineer` terpisah untuk tulis test yang lebih komprehensif (edge cases, integration test)

## Fase 5 — Quality Check (proporsional)
15. Cek regresi: grep semua caller/penggunaan dari fungsi/class yang **DIMODIFIKASI** (bukan yang baru dibuat)
    → Jika ada caller yang mungkin terdampak: verifikasi atau sesuaikan
16. **Quality check berdasarkan ukuran perubahan**:
    → **≤ 3 file**: self-review checklist ringkas:
      - Security: SQL injection, XSS, CSRF, auth check
      - Preservation: apakah kode existing terhapus yang seharusnya tidak?
      - Reuse: apakah ada duplikasi dengan komponen/fungsi existing?
    → **4-6 file**: spawn agent `code-reviewer` dengan section yang relevan saja
    → **7+ file atau full path**: spawn `code-reviewer` DAN `refactor-engineer` secara **paralel**:
      - `code-reviewer` fokus security, correctness, preservation
      - `refactor-engineer` fokus duplikasi, structure, anti over-engineering
      - Gabungkan findings, fix CRITICAL dulu
      - Re-review sekali jika ada fix CRITICAL (maks 1 iterasi tambahan)

## Fase 6 — Verifikasi
17. Jalankan test suite lagi:
    → Test yang sebelumnya PASS (di baseline step 4) harus tetap PASS
    → Test baseline yang sudah FAIL di step 4 tidak boleh bertambah
    → Test baru yang ditulis di Fase 4 harus PASS semua
18. Jalankan static analysis:
    - Linting: Python `uv run ruff check .` | PHP `./vendor/bin/pint --test` | TS `pnpm lint`
    - Type check: Python `uv run mypy .` (jika ada) | TS `pnpm type-check`
    - Migration: Django `uv run python manage.py makemigrations --check --dry-run` | Laravel `php artisan migrate:status`
    → Perbaiki semua error sebelum lanjut
19. Load skill `render-chain-verification` dan jalankan (WAJIB jika task melibatkan URL, view/controller, atau template/component)
    → Jika task tidak melibatkan URL/view/template: skip step ini
20. Pastikan kode LENGKAP — tidak ada `TODO`, `FIXME`, `pass`, placeholder
21. Load skill `sop-devlog` dan tulis/update development log:
    → **Cek file existing dulu** — cek `docs/devlogs/` apakah sudah ada file yang mengandung nama branch aktif
    → Jika file sudah ada: update tabel Perubahan dan section yang terdampak
    → Jika file belum ada: buat baru dengan semua section yang relevan
    → Ini adalah devlog lengkap untuk fitur baru — isi semua section yang relevan
    → File ini ikut di-commit bersama kode
22. **Auto-update CLAUDE.md** (incremental — JANGAN full regenerate, gunakan `Edit`):
    → **Cek mode Module Map dulu**: kalau di CLAUDE.md Module Map pakai `@docs/claude/modules/<nama>.md` references = **Mode Split** → edit file detail per-modul di `docs/claude/modules/<nama>.md`, di CLAUDE.md cuma update flow/hub kalau berubah. Kalau listing model/view/service inline langsung di CLAUDE.md = **Mode Inline** → edit langsung di CLAUDE.md.
    → Update section **Module Map** (di file yang tepat sesuai mode) jika:
      - Menambah model/view/service/URL baru → tambahkan ke listing modul terkait
      - Membuat modul/folder baru → tambah entry modul baru dengan business flow (+ buat file baru di `docs/claude/modules/` kalau Mode Split)
      - Membuat library/package/utility baru (folder lib/, packages/, utils/, helpers/, atau sejenisnya) → tambah entry dengan deskripsi fungsi
      - Mengubah/menghapus class/function → update listing
      - Business flow berubah (alur, dependensi antar modul, integrasi baru) → update deskripsi flow dan hub modules (selalu di CLAUDE.md, bukan di file per-modul)
    → Update section **Shared UI Components** jika:
      - Menambah komponen UI reusable baru (template, component, partial)
    → Update section **Integration Points** jika:
      - Menambah entry point navigasi baru (menu sidebar, dashboard link)
    → Update section **API Patterns** jika:
      - Menambah/mengubah response format, pagination, atau API convention
    → Update section **Template & Layout** jika:
      - Menambah layout baru atau mengubah blocks di base template
    → Update section **Database Conventions** jika:
      - Mengubah konvensi DB (soft delete, audit fields, ID strategy)
    → Update section **Signals & Events** jika:
      - Menambah/mengubah signal, event, atau observer
    → Update section **Tech Stack / Core Libraries / Perintah Penting / Struktur Direktori** jika:
      - Dependency baru di-install (pip install, npm install, composer require, dll) → update daftar dependency
      - Membuat folder/struktur baru → update struktur direktori
      - Stack berubah atau cara run berubah
    → Jika tidak ada perubahan di atas: skip step ini
23. Commit dengan format conventional commits:
    - `feat:` fitur baru
    - `fix:` bug fix
    - `docs:` dokumentasi
    - `refactor:` refactor
    - `test:` test
    - `chore:` maintenance
    - **1 task = 1 commit** — jangan campur fitur berbeda
    - JANGAN tambahkan `Co-Authored-By` di commit message
24. Buat ringkasan singkat:
    - Apa yang diimplementasi
    - File apa saja yang diubah
    - Apakah ada hal yang perlu direview manual oleh tim
