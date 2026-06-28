# /imp.setup — Generate CLAUDE.md untuk Project Ini

Analisis project ini dan buat file `CLAUDE.md` yang sesuai dengan kondisi aktual project.

## Langkah 1 — Kumpulkan Semua Data (SATU Perintah Bash)

**WAJIB**: Jalankan seluruh blok Bash di bawah sebagai **satu tool call**.
JANGAN eksplorasi satu-satu dengan Read/Glob/Grep — setiap tool call terpisah = 1 round-trip API yang lambat.

```bash
# ── Existing CLAUDE.md ──

echo "=== EXISTING_CLAUDE_MD ==="
[ -f CLAUDE.md ] && echo "FOUND" || echo "NOT_FOUND"

# ── Framework & Dependencies ──

echo "=== FRAMEWORK_FILES ==="
for f in artisan manage.py app/manage.py next.config.js next.config.ts next.config.mjs \
         capacitor.config.ts capacitor.config.js capacitor.config.mjs; do
  [ -f "$f" ] && echo "FOUND: $f"
done

echo "=== PACKAGE_JSON ==="
for p in package.json frontend/package.json theme/package.json; do
  [ -f "$p" ] && echo "--- $p ---" && cat "$p"
done

echo "=== PYTHON_CONFIG ==="
[ -f pyproject.toml ] && echo "--- pyproject.toml ---" && cat pyproject.toml || true

echo "=== COMPOSER ==="
[ -f composer.json ] && cat composer.json || true

echo "=== DAISYUI_CHECK ==="
grep -rl "btn btn-primary\|card card-body\|modal-box\|drawer-content" \
  --include="*.html" --include="*.blade.php" --include="*.tsx" --include="*.jsx" \
  . 2>/dev/null | grep -v node_modules | grep -v .venv | head -5

# ── Infrastructure & Config ──

echo "=== ENV ==="
[ -f .env.example ] && cat .env.example || { [ -f .env.sample ] && cat .env.sample; } || true

echo "=== DOCKER ==="
[ -f docker-compose.yml ] && cat docker-compose.yml || \
  { [ -f docker-compose.yaml ] && cat docker-compose.yaml; } || true

echo "=== MAKEFILE ==="
[ -f Makefile ] && grep -E '^[a-zA-Z_][a-zA-Z0-9_-]*:' Makefile || true

echo "=== PROJECT_CONFIG ==="
# Django settings
for sf in settings.py */settings.py */settings/base.py config/settings.py \
          config/settings/base.py; do
  if [ -f "$sf" ]; then
    echo "--- $sf ---"
    grep -n "AUTH_USER_MODEL\|SESSION_ENGINE\|SESSION_COOKIE\|AUTHENTICATION_BACKENDS\|LOGIN_URL\|LOGIN_REDIRECT\|CELERY\|CACHES" "$sf" 2>/dev/null
    sed -n '/^MIDDLEWARE/,/^\]/p' "$sf" 2>/dev/null
    sed -n '/^INSTALLED_APPS/,/^\]/p' "$sf" 2>/dev/null
    sed -n '/^DATABASES/,/^}/p' "$sf" 2>/dev/null | head -15
    sed -n '/^REST_FRAMEWORK/,/^}/p' "$sf" 2>/dev/null | head -20
  fi
done 2>/dev/null
# Laravel config
for sf in config/auth.php config/session.php bootstrap/app.php; do
  [ -f "$sf" ] && echo "--- $sf ---" && cat "$sf" 2>/dev/null | head -60
done 2>/dev/null
# Next.js middleware & config
for sf in next.config.js next.config.ts next.config.mjs \
          middleware.ts middleware.js src/middleware.ts src/middleware.js; do
  [ -f "$sf" ] && echo "--- $sf ---" && cat "$sf" 2>/dev/null | head -50
done 2>/dev/null

# ── Codebase Structure & Modules ──

echo "=== DIR_TREE ==="
find . -maxdepth 2 -type d \
  ! -path './.git*' ! -path './.venv*' \
  ! -path './node_modules*' ! -path './__pycache__*' \
  2>/dev/null | sort

echo "=== MODULE_SCAN_PYTHON ==="
for dir in app/*/ apps/*/ src/*/; do
  [ -d "$dir" ] || continue
  HAS_PY=$(find "$dir" -maxdepth 1 -name "*.py" 2>/dev/null | head -1)
  [ -z "$HAS_PY" ] && continue
  echo "--- ${dir%/} ---"
  for f in models.py views.py viewsets.py services.py urls.py \
           forms.py serializers.py tasks.py signals.py admin.py; do
    [ -f "$dir$f" ] && echo "  $f:" && \
      grep -E "^class |^def |^async def " "$dir$f" 2>/dev/null | sed 's/^/    /'
  done
done 2>/dev/null

echo "=== MODULE_SCAN_PHP ==="
for f in app/Models/*.php; do
  [ -f "$f" ] && echo "--- Model: $(basename "$f" .php) ---" && \
    grep -E "^\s*(public|protected|private)\s+(static\s+)?function " "$f" 2>/dev/null | head -20
done 2>/dev/null
for f in app/Http/Controllers/*.php; do
  [ -f "$f" ] && echo "--- Controller: $(basename "$f" .php) ---" && \
    grep -E "^\s*(public|protected|private)\s+(static\s+)?function " "$f" 2>/dev/null | head -20
done 2>/dev/null
for f in app/Services/*.php; do
  [ -f "$f" ] && echo "--- Service: $(basename "$f" .php) ---" && \
    grep -E "^\s*(public|protected|private)\s+(static\s+)?function " "$f" 2>/dev/null | head -20
done 2>/dev/null

echo "=== MODULE_SCAN_JS ==="
for dir in src/app/ src/pages/ app/ pages/ \
           src/components/ components/ src/lib/ lib/; do
  [ -d "$dir" ] && echo "--- $dir ---" && \
    find "$dir" -maxdepth 2 -type f \
      \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \) \
      2>/dev/null | head -30
done 2>/dev/null

echo "=== URL_PATTERNS ==="
grep -rn "path(" --include="*.py" \
  */urls.py app/*/urls.py apps/*/urls.py 2>/dev/null | grep -v .venv | head -100
grep -rn "Route::" --include="*.php" routes/ 2>/dev/null | head -100

echo "=== CROSS_MODULE_DEPS ==="
# Python: cross-module imports from services & views (business logic layer)
grep -rn "^from " --include="*.py" \
  app/*/services*.py app/*/views*.py apps/*/services*.py apps/*/views*.py \
  2>/dev/null | grep -v __pycache__ | grep -v .venv | \
  grep -E "from (app|apps)\." | head -80
# PHP: cross-module use statements in Services & Controllers
grep -rn "^use App\\\\" --include="*.php" \
  app/Services/ app/Http/Controllers/ 2>/dev/null | head -80

# ── UI & Templates ──

echo "=== SHARED_COMPONENTS ==="
find . -type f \
  \( -name "*.html" -o -name "*.blade.php" -o -name "*.tsx" -o -name "*.jsx" \) \
  \( -path "*/components/*" -o -path "*/includes/*" -o -path "*/partials/*" \
     -o -path "*/shared/*" -o -path "*/common/*" \) \
  2>/dev/null | grep -v node_modules | grep -v .venv | head -80

echo "=== TEMPLATE_HIERARCHY ==="
# Django base templates & blocks
for tf in templates/base.html templates/base/base.html app/templates/base.html \
          templates/layout.html; do
  [ -f "$tf" ] && echo "--- $tf ---" && \
    grep -n "{% block\|{% extends\|{% include" "$tf" 2>/dev/null
done 2>/dev/null
# Laravel layouts
for tf in resources/views/layouts/app.blade.php resources/views/layouts/main.blade.php \
          resources/views/app.blade.php; do
  [ -f "$tf" ] && echo "--- $tf ---" && \
    grep -n "@yield\|@section\|@stack\|@include" "$tf" 2>/dev/null
done 2>/dev/null
# Next.js layouts
for tf in app/layout.tsx app/layout.ts src/app/layout.tsx src/app/layout.ts; do
  [ -f "$tf" ] && echo "--- $tf ---" && cat "$tf" 2>/dev/null | head -40
done 2>/dev/null
# All layout/base files
find . -type f \( -name "base.html" -o -name "layout.html" -o -name "app.blade.php" \
  -o -name "layout.tsx" -o -name "layout.ts" \) \
  2>/dev/null | grep -v node_modules | grep -v .venv | head -15

# ── Architecture & Patterns ──

echo "=== BASE_CLASSES ==="
# Python abstract/base classes, mixins
grep -rn "^class Base\|^class Abstract\|Mixin):" --include="*.py" \
  app/ apps/ src/ 2>/dev/null | grep -v __pycache__ | grep -v .venv | grep -v migrations | head -30
# PHP abstract classes, traits
grep -rn "^abstract class\|^trait " --include="*.php" \
  app/ src/ 2>/dev/null | head -30

echo "=== CUSTOM_MIDDLEWARE ==="
find . -type f \( -name "middleware*.py" -o -name "*Middleware*.php" -o -name "middleware*.ts" \) \
  2>/dev/null | grep -v node_modules | grep -v .venv | grep -v __pycache__ | head -20

echo "=== API_PATTERNS ==="
# Django REST Framework config
grep -rn "DEFAULT_PAGINATION\|DEFAULT_RENDERER\|PAGE_SIZE\|EXCEPTION_HANDLER" --include="*.py" \
  */settings.py */settings/base.py config/settings.py config/settings/base.py 2>/dev/null | head -10
# Custom response/pagination classes
grep -rn "class.*Pagination\|class.*Renderer\|class.*Response" --include="*.py" \
  app/core/ app/common/ apps/core/ 2>/dev/null | head -15
# Laravel API resources & response traits
grep -rn "class.*Resource extends\|class.*Collection extends\|trait.*Api\|trait.*Response" \
  --include="*.php" app/ 2>/dev/null | head -15
# Next.js API routes
find . -path "*/api/*" \( -name "route.ts" -o -name "route.js" \) \
  2>/dev/null | grep -v node_modules | head -15

echo "=== DB_CONVENTIONS ==="
# Python base/core model conventions
for mf in app/core/models.py app/common/models.py apps/core/models.py src/core/models.py; do
  [ -f "$mf" ] && echo "--- $mf ---" && cat "$mf" 2>/dev/null | head -60
done 2>/dev/null
# PHP model conventions
grep -rn "use SoftDeletes\|HasUuids\|HasFactory\|\\\$casts\|\\\$guarded\|\\\$fillable" \
  --include="*.php" app/Models/ 2>/dev/null | head -20

echo "=== SIGNALS_EVENTS ==="
# Django signals
for f in app/*/signals.py apps/*/signals.py; do
  [ -f "$f" ] && echo "--- $f ---" && cat "$f" 2>/dev/null | head -40
done 2>/dev/null
# Laravel events & observers
find . -type f \( -name "*Observer.php" -o -name "*Listener.php" \) \
  -path "*/app/*" 2>/dev/null | head -20
[ -f app/Providers/EventServiceProvider.php ] && echo "--- EventServiceProvider ---" && \
  cat app/Providers/EventServiceProvider.php 2>/dev/null | head -50

# ── Claude Config ──

echo "=== AGENTS ==="
for f in .claude/agents/*.md; do
  [ -f "$f" ] && echo "--- $(basename "$f" .md) ---" && head -10 "$f"
done

echo "=== SKILLS ==="
for f in .claude/skills/*/SKILL.md; do
  [ -f "$f" ] && echo "--- $(basename "$(dirname "$f")") ---" && head -10 "$f"
done

echo "=== COMMANDS ==="
ls .claude/commands/ 2>/dev/null

echo "=== DONE ==="
```

## Langkah 2 — Baca CLAUDE.md Existing (jika ada)

Dari output `EXISTING_CLAUDE_MD`:

- **Jika `NOT_FOUND`**: lanjut ke Langkah 3, mode = **generate baru**
- **Jika `FOUND`**: baca seluruh `CLAUDE.md` dengan `Read`, lalu identifikasi konten yang harus dipertahankan. Mode = **merge/update**

### Aturan Merge

Saat mode merge/update, klasifikasikan setiap section di CLAUDE.md existing:

**Section yang di-REPLACE dari scan** (data faktual — scan lebih akurat dari teks lama):
- Tech Stack, Core Libraries, Perintah Penting, Struktur Direktori
- Module Map: **listing** model/view/service/URL (baris `- **models**:`, `- **views**:`, dst)
- Database Conventions, API Patterns, Template & Layout
- Base Classes & Utilities, Auth & Session, Signals & Events
- Shared UI Components, Integration Points
- Agent & Skill yang Tersedia

**Konten yang HARUS dipertahankan** (modifikasi user — tidak bisa di-derive dari scan):
- **Section custom** — heading yang TIDAK ada di template standar → pertahankan utuh di posisi yang sama
- **Business flow description** di Module Map — teks deskriptif setelah heading modul (`### <path/modul/> — ...` dan baris flow di bawahnya). Jika user sudah menulis/memperbaiki flow → pertahankan teks user, hanya tambahkan modul BARU yang belum ada
- **Hub modules** — pertahankan daftar existing, tambahkan hub baru jika terdeteksi dari scan
- **Mode Module Map** — kalau CLAUDE.md existing pakai `@docs/claude/modules/...` di Module Map, itu **Mode Split** (Langkah 3.4). Pertahankan mode-nya: update file detail di `docs/claude/modules/<nama>.md` untuk listing baru, tambah file baru untuk modul baru, JANGAN consolidate balik ke inline. Kalau existing inline tapi sekarang modul ≥8 → switch ke Split (informasikan ke user di summary)
- **Release Config** — pertahankan utuh (dikonfigurasi user via `/imp.release`, bukan dari scan)
- **Aturan Umum** — section ini mungkin sudah di-edit user (tambah aturan, ubah threshold, tambah konvensi). **Merge**: pertahankan semua aturan custom user, update hanya sub-section template (Plan Before Code, Development Log, Update CLAUDE.md, Aturan Kode) jika template berubah
- **Workflow** — pertahankan jika user sudah menambah langkah custom

**Prinsip**: jika ragu apakah konten dari user atau dari generate → **pertahankan** (lebih aman kehilangan update scan daripada kehilangan tulisan user)

## Langkah 3 — Analisis Output & Generate CLAUDE.md

### 3.1 Deteksi Framework

Dari output FRAMEWORK_FILES + dependency files:
- `artisan` + composer "laravel" → **Laravel**
- `manage.py`/`app/manage.py` + pyproject/uv.lock "django" → **Django**
- `next.config.*` + package.json "next" → **Next.js**
- `pyproject.toml`/`uv.lock` tanpa Django → **Python generik**
- `composer.json` tanpa Laravel → **PHP generik**
- Tidak ada → **General**

### 3.2 Deteksi DaisyUI

Dari output PACKAGE_JSON + DAISYUI_CHECK:
- Jika `daisyui` ada di dependencies → catat versinya
- Jika tidak di package.json tapi DAISYUI_CHECK menemukan file → tanya user via `AskUserQuestion`: "Project ini menggunakan class DaisyUI tapi tidak ada di package.json. Versi berapa? (3/4/5)"
- Jika ditemukan tapi versi tidak jelas → tanya user via `AskUserQuestion`
- Jika versi di luar 3/4/5 → catat: `DaisyUI v<N> — skill tidak tersedia, gunakan WebSearch`

### 3.3 Petunjuk Pengisian

- Setiap section CLAUDE.md memiliki **scan source** di header instruksi (contoh: `[dari: MODULE_SCAN_*]`)
- Jika scan output untuk suatu section **kosong** → tulis fallback text yang disediakan di template, JANGAN kosongkan section
- Data dari ENV digunakan implisit untuk menentukan database, cache backend, dan env vars — tidak ada section terpisah
- Isi harus berdasarkan **hasil analisis aktual**, bukan template generik
- **Mode merge**: untuk section yang di-replace, gunakan data scan terbaru. Untuk konten yang dipertahankan, ikuti aturan merge di Langkah 2

### 3.4 Mode Module Map: Inline vs Split

CLAUDE.md punya budget ~40k karakter (di atas itu Claude Code menampilkan warning performance + ikut di-load tiap turn). Module Map biasanya jadi biang ukuran di project besar (10+ modul). Tentukan mode berdasarkan jumlah modul dari `MODULE_SCAN_PYTHON` / `MODULE_SCAN_PHP` / `MODULE_SCAN_JS`:

**Mode Inline** (default — modul <8):
- Tulis seluruh Module Map (listing model/view/service/URL + flow) langsung di `CLAUDE.md`
- Cocok untuk project kecil-medium yang masih nyaman dibaca dalam satu file

**Mode Split** (modul ≥8 atau estimasi Module Map >20k char):
- Untuk tiap modul, tulis listing detail ke file terpisah: `docs/claude/modules/<nama_modul>.md`
- Di `CLAUDE.md` Module Map, tulis hanya: `### <path/modul/> — <deskripsi>`, baris flow 1 baris, lalu `@docs/claude/modules/<nama_modul>.md` di baris berikutnya
- Hub modules list TETAP inline di `CLAUDE.md` (penting untuk impact analysis)
- Format file per-modul:
  ```markdown
  # <path/modul/>

  <baris flow lengkap + dependencies>

  - **models**: ...
  - **views**: ...
  - **services**: ...
  - **urls**: ...
  - **templates**: ...
  ```
- Buat folder `docs/claude/modules/` dulu kalau belum ada (`mkdir -p docs/claude/modules`)
- Hasil: `CLAUDE.md` tetap ringkas (<40k char), detail per-modul lazy-load lewat `@import` saat Claude butuh

**Mode keputusan**:
1. Hitung jumlah modul dari output `MODULE_SCAN_*`
2. Kalau <8 modul → **Inline**
3. Kalau ≥8 modul → **Split**
4. Kalau borderline (6-7 modul tapi listing panjang) → estimasi: kalau total karakter Tech Stack + Core Libraries + Struktur Direktori + Module Map listing >35k → **Split**, kalau tidak → **Inline**

**Mode merge dengan Split**: kalau CLAUDE.md existing sudah pakai `@docs/claude/modules/...` references → pertahankan mode Split. Update file per-modul individual, tambah file baru untuk modul baru, JANGAN consolidate balik ke inline.

### 3.5 Template CLAUDE.md

Susun CLAUDE.md mengikuti template berikut.
- **Mode generate baru**: tulis seluruh file dari template ini
- **Mode merge**: gunakan template sebagai kerangka, terapkan aturan merge dari Langkah 2
- **Module Map** mengikuti mode dari Langkah 3.4 (Inline / Split)

```markdown
# <Nama Project> — Claude Code Configuration

## Tech Stack
[dari: FRAMEWORK_FILES, PACKAGE_JSON, PYTHON_CONFIG, COMPOSER, DOCKER, ENV]
- **Backend**: <framework> (<bahasa> <versi>)
- **Frontend**: <framework> (jika ada)
- **UI Library**: <DaisyUI versi> (jika ada)
- **Database**: <database + versi jika terdeteksi>
- **Container**: Docker & Docker Compose (jika ada)
- **Package Manager**: <package manager>

## Core Libraries
[dari: PACKAGE_JSON, PYTHON_CONFIG, COMPOSER]
Key dependencies yang mempengaruhi arsitektur:
- **<nama library>** <versi> — <fungsi singkat>

Fokus: ORM, API framework, auth, cache, task queue, search, file storage, UI framework, state management.
Skip: dev tools (linter, formatter, test runner), utility trivial.

## Perintah Penting
[dari: MAKEFILE, PACKAGE_JSON scripts, framework CLI]
\`\`\`bash
<commands>
\`\`\`

## Struktur Direktori
[dari: DIR_TREE]
\`\`\`
<tree singkat — hanya folder utama, tambahkan deskripsi singkat per folder>
\`\`\`

## Module Map
[dari: MODULE_SCAN_*, URL_PATTERNS, CROSS_MODULE_DEPS]

**Hub modules** (hati-hati saat modifikasi — banyak modul tergantung):
<Dari CROSS_MODULE_DEPS, identifikasi modul yang di-import oleh 3+ modul lain (reverse dependency):>
- `<hub_module/>` ← <list modul yang depend on hub>

**Mode Inline** (kalau modul <8 — lihat Langkah 3.4):

### <path/modul/> — <deskripsi singkat>
<1 baris business flow: alur bisnis utama modul dan dependensi ke modul lain>
- **models**: <NamaClass1>, <NamaClass2>
- **views**: <NamaView1>, <NamaView2>
- **services**: <nama_fungsi1>(), <nama_fungsi2>()
- **urls**: <url patterns>
- **templates**: <file list jika ada>

**Mode Split** (kalau modul ≥8 — lihat Langkah 3.4):

### <path/modul/> — <deskripsi singkat>
<1 baris business flow>
@docs/claude/modules/<nama_modul>.md

Lalu tulis detail listing per modul ke `docs/claude/modules/<nama_modul>.md` dengan format yang ada di Langkah 3.4.

Contoh hub modules: "`master_data/` ← cuti/, hr/, project/, pengaturan/"
Contoh business flow: "Pengajuan cuti → approval atasan via approval engine → kuota terpotong. Depends: approval/, pengaturan/, master_data/"

List SEMUA modul. Modul kecil (1-2 file) cukup 1 baris + flow (selalu Inline, tidak perlu file terpisah).
Business flow WAJIB setiap modul — membantu flow impact analysis di `/imp.dev`.

## Database Conventions
[dari: DB_CONVENTIONS]
- **ID strategy**: <UUID / BigAutoField / auto-increment>
- **Timestamps**: <created_at + updated_at / custom fields / none>
- **Soft delete**: <ya (field: is_deleted/deleted_at) / tidak>
- **Audit fields**: <created_by, updated_by / none>
- **Naming**: <snake_case / convention lain>

## API Patterns
[dari: API_PATTERNS, PROJECT_CONFIG (REST_FRAMEWORK)]
- **Response format**: <standard wrapper `{status, data, message}` / langsung>
- **Pagination**: <class/style>
- **API prefix**: <base URL>
- **Serialization**: <DRF Serializers / API Resources / manual>
- **Error format**: <format standar>

Jika belum ada API: "Belum ada API layer."

## Template & Layout
[dari: TEMPLATE_HIERARCHY]
- **Base template**: `<path>` — blocks: `<list blocks>`
- **Layout variants**: <list jika ada>
- **Common blocks**: <block names yang sering di-override>

Untuk Next.js: dokumentasikan layout hierarchy dari app/ directory.
Jika tidak ada template system: "Tidak ada template system."

## Base Classes & Utilities
[dari: BASE_CLASSES, CUSTOM_MIDDLEWARE]
Class yang HARUS di-extend/di-reuse:
- `<path>::<ClassName>` — <deskripsi singkat>

Jika tidak ada: "Tidak ada custom base classes — gunakan default framework."

## Shared UI Components
[dari: SHARED_COMPONENTS]
Komponen reusable yang sudah ada:
- `<path/ke/component>` — <deskripsi singkat>

Jika belum ada: "Belum ada shared components."

## Integration Points
[dari: TEMPLATE_HIERARCHY, SHARED_COMPONENTS]
Entry points untuk menghubungkan fitur baru:
- **Sidebar/navigation**: `<path>`
- **Dashboard**: `<path>` (jika ada)
- **URL registration**: `<path ke main urls/routes>`

## Auth & Session
[dari: PROJECT_CONFIG, BASE_CLASSES]
- **User model**: `<path>::<ClassName>` (<custom/default, extends apa>)
- **Auth backend**: <session-based / JWT / OAuth / Sanctum / NextAuth>
- **Session**: <backend — database, Redis, cookie, file>
- **Key middleware**: <auth, permission, CORS, rate limit>
- **Login URL**: <URL>
- **Permission pattern**: <decorator / mixin / policy / guard / middleware>

Jika belum ada auth: "Auth belum dikonfigurasi."

## Signals & Events
[dari: SIGNALS_EVENTS]
Registered signals/events/observers (hidden side effects — modifikasi model bisa trigger aksi tak terduga):
- `<signal/event>` di `<path>` — <apa yang trigger, apa yang terjadi>

Jika tidak ada: "Tidak ada signals/events/observers."

## Release Config
Konfigurasi default untuk `/imp.release`. Diisi otomatis saat pertama kali menjalankan `/imp.release`.
- **release_remote**: <belum dikonfigurasi — jalankan `/imp.release`>
- **release_branch**: <belum dikonfigurasi — jalankan `/imp.release`>

## Workflow
Gunakan `/imp.dev <task>` untuk mengerjakan fitur. Workflow otomatis:
1. **Persiapan** — Cek branch, pull, jalankan test
2. **Analisis** — Cek Module Map, baca file terkait, analisis dampak
3. **Plan** — Masuk plan mode, buat implementation plan, tunggu approval user
4. **Eksekusi** — Implementasi sesuai plan yang disetujui
5. **Quality Check** — Code review + refactor
6. **Verifikasi** — Test, commit, ringkasan

## Aturan Umum (WAJIB diikuti setiap saat)

### Reuse First
- Sebelum menulis kode baru, **cek Module Map dan Shared UI Components** di atas
- Kalau Module Map pakai `@docs/claude/modules/<nama>.md` (Mode Split), baca file detail modul terkait via `Read` untuk lihat model/view/service/URL existing — JANGAN skip karena belum ke-load
- **DILARANG membuat komponen UI atau fungsi baru jika sudah ada yang serupa** — gunakan yang existing
- Jika perlu modifikasi, extend yang existing daripada buat baru

### Plan Before Code (WAJIB — tanpa pengecualian)
- **DILARANG KERAS menulis/mengedit kode implementasi SEBELUM user menyetujui plan**
- **SEMUA perubahan kode WAJIB masuk `EnterPlanMode`** — sekecil apapun perubahannya, termasuk fix 1 file
- Alur WAJIB: analisis → `EnterPlanMode` → tulis plan → tunggu user approve via `ExitPlanMode` → baru implementasi
- Ini berlaku untuk SEMUA prompt: `/imp.*` commands, prompt ad-hoc, maupun instruksi langsung dari user
- **Satu-satunya pengecualian**: prompt yang TIDAK mengubah kode (pertanyaan, review, analisis read-only)

### Development Log (WAJIB — setiap prompt yang mengubah kode)
**PENTING: Aturan ini berlaku untuk SEMUA prompt — termasuk prompt ad-hoc di luar command `/imp.*`.**
Setiap kali selesai mengerjakan prompt yang mengubah kode, WAJIB:
1. Load skill `sop-devlog`
2. Update file `docs/devlogs/<YYYYMMDD>-<nama_branch>.md`
3. Commit devlog bersama kode perubahan

Contoh prompt ad-hoc yang TETAP harus update devlog:
- "buatkan library untuk handle PDF" → kode berubah → update devlog ✓
- "install package redis dan buat wrapper-nya" → kode berubah → update devlog ✓
- "tambah helper function untuk format currency" → kode berubah → update devlog ✓

Skip HANYA untuk: fix typo, rename variabel, formatting saja.

### Update CLAUDE.md (WAJIB — setiap prompt yang mengubah kode)
**PENTING: Aturan ini berlaku untuk SEMUA prompt — termasuk prompt ad-hoc di luar command `/imp.*`.**
Setiap kali selesai mengerjakan prompt yang mengubah kode, cek apakah CLAUDE.md perlu di-update.
Update secara incremental (via `Edit`, JANGAN full regenerate):

**Cek mode Module Map dulu**: kalau CLAUDE.md pakai `@docs/claude/modules/<nama>.md` references = **Mode Split** → listing model/view/service/URL ada di file detail `docs/claude/modules/<nama>.md`, edit di sana. Flow + hub modules tetap di CLAUDE.md. Kalau listing inline di CLAUDE.md = **Mode Inline** → edit langsung di CLAUDE.md.

- Module/model/view/service/URL baru → update **Module Map** (listing di file yang tepat sesuai mode + business flow + hub modules di CLAUDE.md jika ada dependensi baru)
- Modul baru → tambah entry di Module Map CLAUDE.md (+ buat file baru `docs/claude/modules/<nama>.md` kalau Mode Split)
- Library/package/utility baru (folder lib/, packages/, utils/, helpers/, atau sejenisnya) → update **Module Map** + **Struktur Direktori**
- Business flow berubah (alur, dependensi antar modul, integrasi baru) → update deskripsi flow dan hub modules di **Module Map** (selalu di CLAUDE.md)
- Shared component baru → update **Shared UI Components**
- Entry point navigasi baru → update **Integration Points**
- API pattern berubah → update **API Patterns**
- Layout/blocks berubah → update **Template & Layout**
- Konvensi DB berubah → update **Database Conventions**
- Signal/event/observer baru → update **Signals & Events**
- Base class/mixin baru → update **Base Classes & Utilities**
- Dependency baru di-install (pip install, npm install, composer require, dll) → update **Tech Stack** dan **Core Libraries**
- Folder/struktur baru dibuat → update **Struktur Direktori**
- Stack berubah atau cara run berubah → update **Tech Stack** dan **Perintah Penting**

Contoh prompt ad-hoc yang TETAP harus update CLAUDE.md:
- "buatkan library untuk handle PDF" → folder baru + dependency baru → update Module Map, Struktur Direktori, Core Libraries ✓
- "install redis dan buat caching layer" → dependency baru + module baru → update Tech Stack, Core Libraries, Module Map ✓
- "tambah utility helpers di folder lib/" → folder baru → update Module Map, Struktur Direktori ✓

Skip HANYA untuk: bug fix tanpa ubah struktur, tambah test, rename variabel, fix typo, formatting.

### Aturan Kode
Lihat skill `coding-standards` untuk aturan lengkap. Highlights:
- Maksimal 88 karakter per baris, 30 baris per function, 400 baris per file
- Type hints WAJIB, docstring WAJIB di public function
- Conventional commits, 1 task = 1 commit
- **DILARANG** menambahkan `Co-Authored-By` pada semua commit — tanpa pengecualian
- Bahasa Indonesia untuk komunikasi, English untuk kode

## Agent & Skill yang Tersedia

### Agents
<list dari AGENTS output dengan deskripsi dari frontmatter>

### Skills
<list dari SKILLS output dengan deskripsi dari frontmatter>

### Commands
<list dari COMMANDS output>
```

## Langkah 4 — Size Budget Check (sebelum konfirmasi)

Setelah menyusun draft CLAUDE.md, hitung ukurannya:
- **Target**: ≤40.000 karakter (di atas itu Claude Code menampilkan warning performance dan tiap turn jadi lambat)
- **Hard limit praktis**: ≤60.000 karakter

Kalau draft >40.000 char:
1. Cek apakah Module Map masih Inline padahal modul ≥8 → switch ke **Mode Split** (Langkah 3.4)
2. Cek section yang membengkak: Module Map listing terlalu detail per modul, Core Libraries terlalu banyak (cuma yang mempengaruhi arsitektur), Struktur Direktori terlalu dalam (cukup 2 level)
3. Pindahkan section panjang non-kritis ke `docs/claude/<topic>.md` + `@import` di CLAUDE.md

Tampilkan info ukuran ke user sebelum konfirmasi:
- Total karakter draft CLAUDE.md
- Jumlah file di `docs/claude/modules/` (kalau pakai Mode Split)
- Status: ✓ di bawah 40k / ⚠ di atas 40k (sarankan trim) / ✗ di atas 60k (wajib split)

## Langkah 5 — Konfirmasi

**Mode generate baru** (CLAUDE.md belum ada):
- Tampilkan preview CLAUDE.md + info ukuran dari Langkah 4
- WAJIB panggil `AskUserQuestion`: "Apakah CLAUDE.md ini sudah sesuai?"
- Opsi: "Setuju, tulis file" / "Ada yang perlu diubah"
- Jika user setuju → tulis file dengan `Write` (CLAUDE.md + semua file di `docs/claude/modules/` kalau Split)
- Jika user minta perubahan → sesuaikan lalu tulis

**Mode merge** (CLAUDE.md sudah ada):
- Tampilkan ringkasan perubahan:
  - Section apa yang di-update dari scan (listing terbaru)
  - Konten user apa yang dipertahankan (business flow, aturan custom, section custom)
  - Modul baru yang ditambahkan (jika ada)
- Tampilkan preview CLAUDE.md hasil merge
- WAJIB panggil `AskUserQuestion`: "CLAUDE.md existing ditemukan. Section scan di-update, konten custom dipertahankan. Sudah sesuai?"
- Opsi: "Setuju, tulis file" / "Ada yang perlu diubah" / "Jangan update, pertahankan yang existing"
- Jika user setuju → tulis file dengan `Write`
- Jika user minta perubahan → sesuaikan lalu tulis
- Jika user pilih pertahankan existing → STOP, jangan tulis apapun

## Catatan Penting
- CLAUDE.md harus **RINGKAS** — target ≤40.000 karakter (di atas itu Claude Code menampilkan warning performance + tiap turn jadi lambat)
- Detail lengkap sudah ada di skills — jangan duplikasi konten skills (coding-standards, framework-patterns, dll)
- Fokus pada informasi **spesifik project ini**: tech stack, module map, shared components, commands
- **Module Map adalah kunci performa** — list semua modul dan public interface agar command tidak perlu eksplorasi dari nol. Untuk project besar (≥8 modul), pakai **Mode Split** (Langkah 3.4) supaya CLAUDE.md tetap di bawah budget
- Hapus tag `[dari: ...]` dari output final — itu hanya petunjuk untuk pengisian
