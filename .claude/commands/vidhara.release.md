# /imp.release — Release Summary untuk Production

$ARGUMENTS

Jika $ARGUMENTS tidak kosong, gunakan sebagai konteks tambahan (misal: nama release, catatan khusus, target environment).

## Purpose

Membuat **ringkasan release** yang membandingkan branch utama (main/master/develop) dengan tag terbaru. Output ini menjadi dokumentasi untuk **BA** (mengetahui fitur apa saja yang naik) dan **DevOps** (mengetahui perintah migration/command yang harus dijalankan di production).

Masalah yang diselesaikan: BA dan DevOps sering tidak tahu ada fitur baru yang membutuhkan migration atau command tertentu, sehingga deployment tidak lengkap.

## Outline

1. **Identifikasi remote, branch, dan tag**:

   Jalankan perintah berikut secara paralel:

   ```bash
   # Semua remote beserta URL-nya
   git remote -v

   # Semua branch lokal dan remote
   git branch -a

   # Semua tag, sorted by version
   git tag --sort=-v:refname

   # Fetch remote tags terbaru
   git fetch --tags 2>/dev/null
   ```

   **A. Cek CLAUDE.md untuk konfigurasi tersimpan:**
   - Baca `CLAUDE.md` → cari section `## Release Config`
   - Jika section ditemukan dan berisi `release_remote` dan `release_branch` → gunakan langsung, **skip step B dan C**
   - Jika section tidak ditemukan atau tidak lengkap → lanjut ke step B dan C (tanya user)

   **B. Tentukan remote** (hanya jika belum ada di CLAUDE.md):
   - Jika hanya ada 1 remote → gunakan langsung
   - Jika ada lebih dari 1 remote → panggil `AskUserQuestion`:
     - Tampilkan daftar remote beserta URL-nya
     - Contoh: `origin (git@gitlab.impstudio.id:team/project.git)`, `upstream (...)`
     - User memilih remote mana yang dipakai sebagai referensi repository
   - Ambil nama repository dari URL remote yang dipilih (bagian terakhir tanpa `.git`)

   **C. Tentukan release branch** (hanya jika belum ada di CLAUDE.md):
   - Cari branch yang tersedia: filter dari `git branch -a` untuk branch umum (`main`, `master`, `develop`, `staging`, `release/*`)
   - Panggil `AskUserQuestion` — tanyakan branch mana yang akan di-release:
     - Tampilkan opsi dari branch yang ditemukan (misal: `develop`, `main`, `staging`)
     - Urutkan berdasarkan konvensi umum: `develop` > `staging` > `main` > `master`
     - User bisa memilih atau ketik branch custom
   - **JANGAN auto-detect** — karena setiap project punya flow berbeda (ada yang release dari `develop`, ada dari `staging`, ada dari `main`)

   **D. Simpan konfigurasi ke CLAUDE.md** (hanya jika step B/C baru dijalankan):
   - Cek apakah `CLAUDE.md` sudah punya section `## Release Config`
   - Jika belum ada → tambahkan section baru di CLAUDE.md (sebelum `## Aturan Umum`) menggunakan `Edit`:
     ```markdown
     ## Release Config
     - **release_remote**: <nama-remote> (`<url-remote>`)
     - **release_branch**: `<nama-branch>`
     ```
   - Jika sudah ada tapi tidak lengkap → update field yang kosong menggunakan `Edit`
   - Informasikan ke user: "Konfigurasi release disimpan di CLAUDE.md. Selanjutnya `/imp.release` akan menggunakan konfigurasi ini otomatis."

   **E. Tentukan tag pembanding:**
   - Jika $ARGUMENTS menyebut 2 tag (misal: "v1.0.0 v1.1.0") → gunakan kedua tag tersebut, skip deteksi
   - Jika $ARGUMENTS menyebut 1 tag → gunakan tag tersebut sebagai tag awal
   - Jika tidak ada tag di arguments:
     - Ambil tag terbaru: `git describe --tags --abbrev=0 <release_branch> 2>/dev/null`
     - Jika tidak ada tag sama sekali → tampilkan error:
       "Tidak ditemukan tag di repository ini. Pastikan sudah ada minimal 1 tag release (misal: v1.0.0)."
   - Tampilkan info ke user: "Membandingkan `<release_branch>` dengan tag `<tag>`"

2. **Baca semua perubahan sejak tag terakhir**:

   Jalankan perintah berikut secara paralel (ganti `<tag>` dengan tag yang terdeteksi, `<branch>` dengan release branch yang dipilih user):

   ```bash
   # Semua commit sejak tag terakhir
   git log <tag>..<branch> --oneline

   # Detail commit messages untuk analisis
   git log <tag>..<branch> --pretty=format:"%h|%s|%an|%ai"

   # File yang berubah
   git diff <tag>..<branch> --stat

   # Full diff untuk analisis detail
   git diff <tag>..<branch>

   # Cek merge commits untuk identifikasi MR/branch
   git log <tag>..<branch> --merges --oneline
   ```

3. **Analisis perubahan — kategorisasi**:

   Baca semua commit messages dan diff, lalu kategorikan setiap perubahan:

   **Deteksi kategori dari commit message prefix:**
   - `feat`/`feature` → **New Feature**
   - `fix`/`bugfix`/`hotfix` → **Bug Fix**
   - `improve`/`enhance`/`perf`/`update` → **Improvement**
   - `refactor` → **Refactor**
   - `docs` → **Documentation**
   - `chore`/`ci`/`build` → **Chore**
   - `style` → **Style**
   - `test` → **Test**
   - Lainnya → analisis dari diff untuk menentukan kategori yang tepat

   **Untuk setiap perubahan, catat:**
   - Deskripsi singkat (apa yang berubah)
   - File utama yang terdampak
   - Apakah ada migration baru
   - Apakah ada command/script baru yang perlu dijalankan
   - Apakah ada environment variable baru
   - Apakah ada dependency baru

4. **Deteksi Migration & Command yang harus dijalankan**:

   Scan diff secara menyeluruh untuk menemukan:

   **A. Database Migration:**
   - Django: file baru di `*/migrations/*.py` (bukan `__init__.py`)
     → Command: `python manage.py migrate` atau `uv run python manage.py migrate`
   - Laravel: file baru di `database/migrations/*.php`
     → Command: `php artisan migrate`
   - Next.js/Prisma: perubahan di `prisma/schema.prisma` atau file baru di `prisma/migrations/`
     → Command: `npx prisma migrate deploy`
   - Drizzle: file baru di `drizzle/` atau perubahan di `drizzle.config.*`
     → Command: `npx drizzle-kit migrate`
   - SQL mentah: file `.sql` baru
     → Tandai: "Ada file SQL baru — perlu dijalankan manual"

   **B. Seeder/Fixture:**
   - Django: file baru di `*/fixtures/*.json` atau `*/fixtures/*.yaml`
     → Command: `python manage.py loaddata <fixture_name>`
   - Laravel: file baru/berubah di `database/seeders/*.php`
     → Command: `php artisan db:seed --class=<SeederName>`

   **C. Management Command / Artisan Command:**
   - Django: file baru di `*/management/commands/*.py`
     → Tandai: "Ada management command baru — cek apakah perlu dijalankan"
   - Laravel: file baru di `app/Console/Commands/*.php`
     → Tandai: "Ada artisan command baru — cek apakah perlu dijalankan"

   **D. Static Assets & Build:**
   - Perubahan di `package.json` (dependencies baru)
     → Command: `pnpm install` / `npm install` / `yarn install`
   - Perubahan di `pyproject.toml` / `requirements.txt` / `uv.lock`
     → Command: `uv sync` / `pip install -r requirements.txt`
   - Perubahan di `composer.json` / `composer.lock`
     → Command: `composer install`
   - Perubahan di frontend build config (`vite.config.*`, `webpack.config.*`, `next.config.*`)
     → Command: `pnpm build` / `npm run build`
   - Django collectstatic: perubahan di `static/` atau `staticfiles/`
     → Command: `python manage.py collectstatic --noinput`

   **E. Environment Variables:**
   - Perubahan di `.env.example` / `.env.sample` / `.env.template`
     → Tandai: "Ada environment variable baru — update .env di production"
   - Grep di diff untuk `os.environ`, `env()`, `process.env.` yang baru ditambahkan
     → List variabel yang perlu ditambahkan

   **F. Cache & Config:**
   - Laravel: perubahan di `config/*.php`
     → Command: `php artisan config:cache`
   - Laravel: perubahan di `routes/*.php`
     → Command: `php artisan route:cache`
   - Perubahan di cron/scheduler
     → Tandai: "Ada perubahan scheduler/cron — update crontab di production"

   **G. Service & Infrastructure:**
   - Perubahan di `docker-compose*.yml`, `Dockerfile*`
     → Tandai: "Ada perubahan Docker config — rebuild container"
   - Perubahan di nginx/apache config
     → Tandai: "Ada perubahan web server config — reload/restart"
   - File baru di `systemd/`, `supervisor/`, atau perubahan di `.service` files
     → Tandai: "Ada perubahan service config — reload systemd/supervisor"

5. **Generate Release Summary**:

   Tampilkan output dengan format berikut:

   ```
   # Release Summary

   **Repository:** <remote-name>/<nama-repo>
   **Release Branch:** `<release_branch>`
   **Perbandingan:** `<tag>` → `<release_branch>`
   **Jumlah Commit:** <N> commits
   **Periode:** <tanggal-tag> — <tanggal-commit-terakhir-di-branch>

   ---

   ## Ringkasan

   <2-4 kalimat rangkuman perubahan utama yang ada di release ini — tulis dalam bahasa yang dipahami BA/non-teknis>

   ---

   ## Daftar Perubahan

   ### New Feature
   - <deskripsi fitur 1>
   - <deskripsi fitur 2>

   ### Bug Fix
   - <deskripsi fix 1>

   ### Improvement
   - <deskripsi improvement 1>

   ### Refactor
   - <deskripsi refactor 1>

   ### Documentation
   - <deskripsi docs 1>

   ### Chore
   - <deskripsi chore 1>

   > Kategori yang tidak ada perubahannya TIDAK ditampilkan.

   ---

   ## Migration & Command

   > **PENTING untuk DevOps**: Jalankan perintah berikut di production **SEBELUM atau SESUDAH** deployment sesuai urutan.

   ### Pre-Deployment (jalankan SEBELUM deploy kode baru)
   <Perintah yang harus dijalankan sebelum kode baru di-deploy, misal: backup database>

   Jika tidak ada → tulis: "Tidak ada pre-deployment command."

   ### Post-Deployment (jalankan SETELAH deploy kode baru)

   | # | Command | Keterangan |
   |---|---------|------------|
   | 1 | `<command>` | <penjelasan singkat — misal: migrasi tabel X> |
   | 2 | `<command>` | <penjelasan singkat> |

   Jika tidak ada → tulis: "Tidak ada post-deployment command."

   ### Environment Variables

   | Variable | Keterangan |
   |----------|------------|
   | `<VAR_NAME>` | <penjelasan — dari .env.example atau konteks kode> |

   Jika tidak ada → tulis: "Tidak ada environment variable baru."

   ### Catatan Deployment

   <Catatan tambahan yang perlu diperhatikan saat deployment:
   - Perubahan Docker/infrastructure
   - Perubahan cron/scheduler
   - Perubahan config web server
   - Data yang perlu di-seed/import
   - Cache yang perlu di-clear
   - Hal lain yang perlu dilakukan manual>

   Jika tidak ada → tulis: "Tidak ada catatan khusus."

   ---

   ## File yang Berubah

   <output dari git diff --stat, atau ringkasan jika terlalu banyak:
   "Total: X files changed, Y insertions(+), Z deletions(-)">
   ```

6. **Jika $ARGUMENTS berisi opsi tambahan**:
   - Jika user menyebut "reset" → abaikan konfigurasi di CLAUDE.md, jalankan step B dan C (tanya ulang), lalu update CLAUDE.md dengan pilihan baru
   - Jika user menyebut "save" atau "simpan" → simpan output ke file `docs/release-notes/<tag>_to_<release-branch>.md`
   - Jika user menyebut tag spesifik (misal: "v1.2.0") → gunakan tag tersebut alih-alih latest tag
   - Jika user menyebut 2 tag (misal: "v1.1.0 v1.2.0") → bandingkan antara kedua tag tersebut

## Contoh Penggunaan

```
# Default — bandingkan release branch dengan latest tag
/imp.release

# Dengan konteks tambahan
/imp.release Release Sprint 12 — fokus module payroll

# Simpan ke file
/imp.release simpan

# Bandingkan dengan tag spesifik
/imp.release v2.1.0

# Bandingkan antara dua tag
/imp.release v2.0.0 v2.1.0

# Reset konfigurasi remote/branch (tanya ulang, update CLAUDE.md)
/imp.release reset
```

## Key Rules

- **READ-ONLY** — Jangan modifikasi file apapun (kecuali jika user minta "simpan")
- **Output langsung ke user** — Default tidak disimpan ke file
- Gunakan bahasa **Indonesia** untuk ringkasan dan deskripsi (audience: BA dan DevOps lokal)
- **Migration & Command section adalah yang PALING PENTING** — pastikan tidak ada yang terlewat
- Scan diff secara menyeluruh untuk migration, jangan hanya andalkan commit message
- Urutkan command di tabel sesuai urutan eksekusi yang benar (dependency install → migration → seed → cache → build)
- Jika tidak yakin apakah command perlu dijalankan → tetap cantumkan dengan catatan "cek apakah perlu dijalankan"
- Jangan fabricate perubahan — hanya deskripsikan apa yang benar-benar ada di diff
- Kategori kosong tidak ditampilkan di output
