---
name: sop-plan-lengkap
description: Template lengkap semua section implementation plan (Tech Stack, Database Schema, Flow, Layout Tampilan, Architecture, dll) beserta contoh CRUD lengkap. Load skill ini untuk level plan "Lengkap" — task dengan fitur CRUD baru, halaman baru, integrasi, atau perubahan DB schema 5+ file.
---

# SOP Implementation Plan — Template Lengkap

> Skill ini melengkapi `sop-plan` (base) dengan template semua section dan contoh lengkap.
> Pastikan skill `sop-plan` sudah di-load untuk overview, aturan, dan section inti (Integration Points, Analisis Dampak, File Changes).

---

### 1. Tech Stack (WAJIB)

```
Tech Stack:

- Backend: Django X.x, Python 3.x+
- Frontend: HTMX + Tailwind CSS 4.x + shadcn/ui 5.x
- Database: PostgreSQL
- Package Manager: UV
```

Catatan: sesuaikan dengan tech stack aktual project (baca dari `CLAUDE.md` atau `pyproject.toml`/`package.json`).

---

### 2. Django App / Module (WAJIB)

```
Django App:

- Module: <nama_app> (app/<nama_app>/)
- <NEW app | UPDATE existing app>
```

Jika UPDATE, sebutkan app mana yang dimodifikasi. Jika NEW, pastikan belum ada app dengan nama yang sama di `INSTALLED_APPS`.

---

### 3. Database Schema & Tables (WAJIB jika ada perubahan DB)

Format field menggunakan tree view:

```
Database Schema & Tables:

- Schema: <nama_schema> (<sudah ada | baru, dibuat di migration XXXX>)
- Table: <schema>.<table_name> (NEW)

Table: <schema>.<table_name> [NEW]
├── id          : UUIDField (PK, default=uuid.uuid4)
├── <field>     : <FieldType> (<constraints>)
├── <field>     : <FieldType> (<constraints>)
├── created_at  : DateTimeField (auto_now_add)
└── updated_at  : DateTimeField (auto_now)

Catatan: <catatan khusus, misal: TANPA soft delete, DENGAN UniqueConstraint, dll>
```

Jika ada **Choices/Enum**, definisikan langsung:

```
Choices: <NamaChoices> (TextChoices)
├── VALUE_1 → "Label 1"
├── VALUE_2 → "Label 2"
└── VALUE_3 → "Label 3"
```

Jika ada **Constraints**:

```
Constraints:
- UniqueConstraint: fields=[<fields>], condition=Q(deleted_at__isnull=True), name="<name>"
- CheckConstraint: check=Q(<condition>), name="<name>"
```

---

### 4. Flow per Halaman (WAJIB)

Setiap halaman/endpoint harus mencakup: view, template, service method, komponen shadcn/ui, **detail HTMX**, dan aksi user.

```
Flow:

1. <Nama Halaman> (<URL path>):
   - View: <view_function_name> (FBV)
   - Template: <app_name>/<path>.html
   - Service method: <ServiceClass>.<method_name>(<params>)
   - Components: <list komponen shadcn/ui: card, table, badge, btn, modal, dll>
   - Actions:
     - <Aksi user> → <response teknis>
       hx-get/post="<url>" hx-target="<target>" hx-swap="<swap strategy>"
     - <Aksi user> → <response teknis>
       hx-get/post="<url>" hx-target="<target>" hx-swap="<swap strategy>"

2. <Nama Halaman> (<URL path>):
   - View: <view_function_name> (FBV)
   - Template: <app_name>/<path>.html
   - Service method: <ServiceClass>.<method_name>(<params>)
   - Components: <list komponen shadcn/ui>
   - Actions:
     - <Aksi user> → <response teknis>
```

**Aturan Flow:**
- Setiap interaksi HTMX WAJIB cantumkan `hx-*` attributes
- Untuk navigasi biasa (non-HTMX), cukup tulis "navigate ke <url>" — termasuk link Edit, Detail, Create yang pindah halaman
- Untuk form submission via HTMX, cantumkan response header (`HX-Redirect`, `HX-Trigger`, dll)
- Komponen UI yang kompleks (kalender, chart, tree view) HARUS dideskripsikan secara spesifik: layout, behavior, interaksi, data source
- **Tabel TIDAK otomatis pakai HTMX** — pakai HTMX hanya jika tabel punya interaksi dinamis (filter, search real-time, delete row inline, infinite scroll). Jika tabel hanya render data dengan navigasi `<a href>` biasa, TIDAK perlu partial `_table.html`

---

### 5. Layout Tampilan (WAJIB jika task melibatkan UI)

Setiap halaman yang terlibat dalam task — baik halaman **baru** maupun halaman **existing yang dimodifikasi** — HARUS disertai ASCII wireframe yang menggambarkan tata letak komponen secara visual. Blueprint ini menjadi acuan utama saat implementasi template — mengurangi ambiguitas dan revisi.

- **Halaman baru (NEW)**: gambar seluruh layout lengkap
- **Halaman existing (UPDATE)**: gambar layout lengkap halaman tersebut, tandai setiap komponen/elemen yang baru ditambahkan dengan flag `(NEW)`
- **Responsive WAJIB**: setiap halaman HARUS digambar untuk desktop DAN mobile agar fit di semua device

> **PENTING:** Wireframe di bawah ini adalah **contoh format saja**. Desain aktual (struktur sidebar, header, footer, komponen, layout grid) **HARUS mengikuti pola/pattern UI yang sudah ada di project**. Explore template/komponen existing terlebih dahulu, lalu gambar wireframe yang konsisten dengan convention project tersebut.

#### Contoh Format — Halaman Baru [NEW]

```
Layout Tampilan:

1. <Nama Halaman> (<URL path>) [NEW]:

   Desktop (≥1024px):
   ┌──────────────────────────────────────────────────────────────────────┐
   │ Header (navbar)                                                     │
   │ [☰ Menu]  [Logo App]              [🔔 Notif] [👤 User ▼]          │
   ├────────────┬─────────────────────────────────────────────────────────┤
   │ Sidebar    │ Main Content                                           │
   │            │                                                        │
   │ ┌────────┐ │ Breadcrumb: Home > Module > Halaman                    │
   │ │ Menu A │ │                                                        │
   │ │  Sub 1 │ │ ┌─ Page Header ──────────────────────────────────────┐ │
   │ │  Sub 2 │ │ │ [Judul Halaman]                  [+ Tombol Aksi]  │ │
   │ │ Menu B │ │ └────────────────────────────────────────────────────┘ │
   │ │  Sub 1 │ │                                                        │
   │ │► Sub 2 │ │ ┌─ Filter Bar ───────────────────────────────────────┐ │
   │ │  Sub 3 │ │ │ [Dropdown A] [Dropdown B] [Search...]    [Filter] │ │
   │ │ Menu C │ │ └────────────────────────────────────────────────────┘ │
   │ │        │ │                                                        │
   │ │        │ │ ┌─ Content Area ─────────────────────────────────────┐ │
   │ │        │ │ │ ┌──────┬──────────┬──────────┬──────────┬────────┐ │ │
   │ │        │ │ │ │ No   │ Kolom A  │ Kolom B  │ Status   │ Aksi   │ │ │
   │ │        │ │ │ ├──────┼──────────┼──────────┼──────────┼────────┤ │ │
   │ │        │ │ │ │ 1    │ ...      │ ...      │ badge    │ ✎ ✕    │ │ │
   │ │        │ │ │ │ 2    │ ...      │ ...      │ badge    │ ✎ ✕    │ │ │
   │ │        │ │ │ └──────┴──────────┴──────────┴──────────┴────────┘ │ │
   │ │        │ │ │                                                    │ │
   │ │        │ │ │ [Pagination: « 1 2 3 ... »]                       │ │
   │ │        │ │ └────────────────────────────────────────────────────┘ │
   │ │        │ │                                                        │
   │ └────────┘ │ Footer: © 2026 App Name v1.0                          │
   ├────────────┴─────────────────────────────────────────────────────────┤
   │ Catatan: Sidebar = drawer (shadcn/ui), ► = menu aktif                 │
   └──────────────────────────────────────────────────────────────────────┘

   Mobile (<768px):
   ┌──────────────────────────┐
   │ [☰]  [Logo]     [👤]    │
   ├──────────────────────────┤
   │ Home > Module > Halaman  │
   ├──────────────────────────┤
   │ [Judul]      [+ Tambah]  │
   ├──────────────────────────┤
   │ [Filter ▼] [Search...]   │
   ├──────────────────────────┤
   │ ┌── Card ──────────────┐ │
   │ │ Kolom A: ...         │ │
   │ │ Kolom B: ...         │ │
   │ │ Status: badge        │ │
   │ │ [Edit] [Delete]      │ │
   │ └──────────────────────┘ │
   │ ┌── Card ──────────────┐ │
   │ │ ...                  │ │
   │ └──────────────────────┘ │
   ├──────────────────────────┤
   │ © 2026 App Name v1.0    │
   └──────────────────────────┘

   Catatan responsif:
   - Sidebar: desktop = drawer permanent, mobile = drawer overlay (toggle via ☰)
   - Tabel → card stack di mobile
   - Footer: sticky bottom di desktop, flow normal di mobile
```

#### Contoh Format — Halaman Existing [UPDATE]

Untuk halaman existing yang dimodifikasi, gambar layout **lengkap** halaman tersebut (bukan hanya bagian yang berubah) agar konteks posisi elemen baru terlihat jelas. Tandai setiap elemen yang baru ditambahkan/diubah dengan `(NEW)`.

```
2. <Nama Halaman Existing> (<URL path>) [UPDATE]:

   Desktop (≥1024px):
   ┌──────────────────────────────────────────────────────────────────────┐
   │ Header (navbar)                                                     │
   │ [☰ Menu]  [Logo App]              [🔔 Notif] [👤 User ▼]          │
   ├────────────┬─────────────────────────────────────────────────────────┤
   │ Sidebar    │ Main Content                                           │
   │            │                                                        │
   │ ┌────────┐ │ Breadcrumb: Home > Module > Halaman                    │
   │ │ Menu A │ │                                                        │
   │ │  Sub 1 │ │ ┌─ Page Header ──────────────────────────────────────┐ │
   │ │  Sub 2 │ │ │ [Judul Halaman]    [Tombol Existing] [+Baru](NEW) │ │
   │ │ Menu B │ │ └────────────────────────────────────────────────────┘ │
   │ │  Sub 1 │ │                                                        │
   │ │► Sub 2 │ │ ┌─ Info Banner ─────────────────────────────(NEW)───┐ │
   │ │  Sub 3 │ │ │ ℹ Pesan atau link ke fitur baru terkait          │ │
   │ │ Menu C │ │ └────────────────────────────────────────────────────┘ │
   │ │        │ │                                                        │
   │ │        │ │ ┌─ Content Area ─────────────────────────────────────┐ │
   │ │        │ │ │ ┌──────┬────────┬────────┬──────(NEW)──┬────────┐ │ │
   │ │        │ │ │ │ No   │ Kol A  │ Kol B  │ Kolom Baru  │ Aksi   │ │ │
   │ │        │ │ │ ├──────┼────────┼────────┼─────────────┼────────┤ │ │
   │ │        │ │ │ │ 1    │ ...    │ ...    │ ...         │ ✎ ✕ ⬇  │ │ │
   │ │        │ │ │ │      │        │        │             │(NEW)⬇  │ │ │
   │ │        │ │ │ └──────┴────────┴────────┴─────────────┴────────┘ │ │
   │ │        │ │ │                                                    │ │
   │ │        │ │ │ [Pagination: « 1 2 3 ... »]                       │ │
   │ │        │ │ └────────────────────────────────────────────────────┘ │
   │ │        │ │                                                        │
   │ │        │ │ ┌─ Summary Card ─────────────────────────────(NEW)──┐ │
   │ │        │ │ │ Total: 25  |  Aktif: 20  |  Nonaktif: 5          │ │
   │ │        │ │ └────────────────────────────────────────────────────┘ │
   │ │        │ │                                                        │
   │ └────────┘ │ Footer: © 2026 App Name v1.0                          │
   └────────────┴─────────────────────────────────────────────────────────┘

   Perubahan di halaman ini:
   - (NEW) Tombol [+Baru] di page header — akses ke fitur baru
   - (NEW) Info Banner — link/pesan terkait fitur baru
   - (NEW) Kolom "Kolom Baru" di tabel — menampilkan data baru
   - (NEW) Tombol ⬇ di kolom Aksi — aksi tambahan (misal: download, export)
   - (NEW) Summary Card di bawah tabel — ringkasan statistik
```

#### Contoh Format — Form & Modal
```
3. <Nama Halaman Form> (<URL path>) [NEW]:

   Desktop (≥1024px):
   ┌──────────────────────────────────────────────────────────────────────┐
   │ Header (navbar)                                                     │
   │ [☰ Menu]  [Logo App]              [🔔 Notif] [👤 User ▼]          │
   ├────────────┬─────────────────────────────────────────────────────────┤
   │ Sidebar    │ Main Content                                           │
   │            │                                                        │
   │ ┌────────┐ │ Breadcrumb: Home > Module > Halaman > Create           │
   │ │ Menu A │ │                                                        │
   │ │  Sub 1 │ │ ┌─ Page Header ──────────────────────────────────────┐ │
   │ │  Sub 2 │ │ │ [Judul Form]                                      │ │
   │ │ Menu B │ │ └────────────────────────────────────────────────────┘ │
   │ │► Sub 1 │ │                                                        │
   │ │  Sub 2 │ │ ┌─ Form Card ────────────────────────────────────────┐ │
   │ │ Menu C │ │ │ ┌─ Fieldset ─────────────────────────────────────┐ │ │
   │ │        │ │ │ │ Label A:  [Input .................]           │ │ │
   │ │        │ │ │ │ Label B:  [Select ▼ .............]           │ │ │
   │ │        │ │ │ │ Label C:  [Date picker ...........]          │ │ │
   │ │        │ │ │ │ Label D:  [Textarea                          │ │ │
   │ │        │ │ │ │            ........................]          │ │ │
   │ │        │ │ │ └────────────────────────────────────────────────┘ │ │
   │ │        │ │ │                                                    │ │
   │ │        │ │ │                        [Batal]  [Simpan]           │ │
   │ │        │ │ └────────────────────────────────────────────────────┘ │
   │ │        │ │                                                        │
   │ └────────┘ │ Footer: © 2026 App Name v1.0                          │
   └────────────┴─────────────────────────────────────────────────────────┘

4. <Modal> (overlay di atas halaman aktif):

   ┌─────────────────────────────────┐
   │ ✕  Konfirmasi Hapus             │
   ├─────────────────────────────────┤
   │                                 │
   │ Apakah Anda yakin ingin         │
   │ menghapus "<nama>"?             │
   │                                 │
   │          [Batal]  [Hapus]       │
   └─────────────────────────────────┘
```

**Aturan Layout Tampilan:**
- **Wireframe di atas adalah contoh format** — struktur layout aktual (sidebar, header, footer, grid, komponen) HARUS mengikuti pola/pattern UI yang sudah ada di project. Explore template existing terlebih dahulu
- **WAJIB untuk setiap halaman yang terlibat** — baik halaman baru maupun halaman existing yang dimodifikasi UI-nya
- **Halaman baru `[NEW]`**: gambar seluruh layout lengkap, semua elemen adalah baru
- **Halaman existing `[UPDATE]`**: gambar layout lengkap halaman (bukan hanya diff), tandai setiap elemen baru dengan `(NEW)`. Sertakan daftar "Perubahan di halaman ini" di bawah wireframe
- **Gunakan ASCII box drawing** (`┌─┐│└─┘├┤┬┴┼`) untuk menggambar wireframe — JANGAN gunakan gambar atau deskripsi teks saja
- **Responsive WAJIB**: setiap halaman HARUS digambar untuk **desktop (≥1024px)** DAN **mobile (<768px)** — tidak boleh skip salah satu. Tablet opsional jika layout berbeda signifikan. Sertakan **catatan responsif** yang menjelaskan perubahan layout antar breakpoint (tabel → card, sidebar → collapse, grid 4 kolom → 1 kolom, dll)
- **Tandai komponen shadcn/ui** yang digunakan (card, table, badge, btn, modal, select, dll) langsung di wireframe atau di catatan
- **Detail konten**: tampilkan nama kolom tabel, label form field, teks tombol, posisi badge — bukan placeholder generik
- **Untuk UI kompleks** (kalender, chart, dashboard, kanban, timeline): gambar detail struktur internal, bukan hanya kotak generik
- **Skip** jika task TIDAK menyentuh UI sama sekali (misal: refactor service, tambah API tanpa tampilan, fix logic backend)

---

### 8. Architecture per Layer (WAJIB)

```
Architecture:

1. Model (<NamaModel>):
   - File: app/<app_name>/models/<model_name>.py
   - db_table = '<schema>"."<table>'
   - <catatan: soft delete / hard delete, QuerySet custom, ordering, dll>

2. Forms (Class-Based):
   - File: app/<app_name>/forms/<form_name>.py
   - <NamaForm>: ModelForm untuk create/edit
   - Fields: <list fields>
   - Widget: <widget khusus, misal DateInput type="date">
   - Validasi: <aturan validasi di luar default ModelForm>

3. Services (Class-Based):
   - File: app/<app_name>/services/<service_name>.py
   - <NamaService>:
     - get_list(<params>) -> QuerySet — daftar data dengan filter
     - get_by_id(id: UUID) -> Optional[<Model>] — single instance
     - create(data: dict) -> <Model> — buat data baru
     - update(instance: <Model>, data: dict) -> <Model> — update data
     - delete(instance: <Model>) -> None — hapus data
     - <method tambahan sesuai kebutuhan fitur>

4. Views (Function-Based):
   - File: app/<app_name>/views/<view_name>.py
   - Decorator: @permission_required_or_superuser('<app>.view_<model>')
   - Views:
     - <view_name>: <HTTP method> <deskripsi>
   - Permission mapping:
     - list → '<app>.view_<model>'
     - create → '<app>.add_<model>'
     - edit → '<app>.change_<model>'
     - delete → '<app>.delete_<model>'

5. URLs:
   - File: app/<app_name>/urls/<url_name>.py
   - app_name = '<namespace>'
   - Patterns:
     - '' → <list_view> (name='list')
     - 'create/' → <create_view> (name='create')
     - '<uuid:id>/edit/' → <edit_view> (name='edit')
     - '<uuid:id>/delete/' → <delete_view> (name='delete')
   - Register di <parent>/urls/__init__.py:
     - path('<url-prefix>/', include('<app>.urls.<module>'))

6. Templates:
   - Lokasi: app/<app_name>/templates/<app_name>/<sub_folder>/
   - <list template files dengan deskripsi singkat>
   - shadcn/ui components: <list komponen yang digunakan>
   - Warna/variant badge (jika ada): <mapping value → warna>

7. Migration:
   - CreateModel <NamaModel> (auto-generated, JANGAN hardcode nomor)
   - <Seed data migration jika perlu: deskripsi data yang di-seed>
```

**Aturan Architecture:**
- Service method `create()` dan `update()` WAJIB ada walaupun hanya wrapper tipis ke `form.save()` — untuk konsistensi dan kemudahan extend di masa depan
- `get_by_id()` gunakan `get_object_or_404()` di view, atau return `Optional` di service
- Permission decorator WAJIB di setiap view function

---

### 10. Error Handling (OPSIONAL — wajib jika ada constraint/validasi khusus)

```
Error Handling:

| Skenario | Response | Detail |
|----------|----------|--------|
| User belum login | 403 Forbidden | @login_required_403 |
| User tidak punya permission | 403 Forbidden | @permission_required_or_superuser |
| Data tidak ditemukan | 404 Not Found | get_object_or_404() |
| Validasi form gagal | Re-render form | Form errors ditampilkan inline |
| <Constraint bisnis> | <Response> | <Detail handling> |

Custom Exceptions (jika ada):
- <NamaException> — <kapan terjadi>
```

---

### 11. Catatan Migration (OPSIONAL)

```
Catatan Migration:

- Schema <nama> sudah ada dari migration <referensi>
- Seed data: <deskripsi data yang perlu di-seed, misal menu item>
  - parent: <referensi parent>
  - url_name: '<namespace>:<view_name>'
  - permission: '<app>.<permission>'
- Dependencies: migration ini depends on <migration lain>
```

---

### 12. Install Command (OPSIONAL)

```
Install Command:

- uv add <package-name>
- pnpm add <package-name>
```

---

### 13. Environment Variables (OPSIONAL)

```
Environment Variables:

- <VAR_NAME>: <deskripsi> (default: <value>)
```

---

### 14. Research Findings (OPSIONAL — wajib jika ada research di Fase 2 imp.dev)

```
Research Findings:

- Best practice: <temuan relevan dari web search>
- Library: <rekomendasi beserta alasan dan license, atau "tidak perlu library baru">
- Pattern yang diadopsi: <snippet/pattern dari dokumentasi resmi>
- Anti-pattern: <hal yang perlu dihindari berdasarkan research>
```

Catatan: section ini menangkap hasil riset eksternal dari step 8 `/imp.dev` agar temuan tidak hilang saat masuk plan mode. Jika research di-skip (task trivial), section ini juga di-skip.

---

## Contoh Lengkap — CRUD Hari Libur

Berikut contoh plan lengkap untuk fitur Kalender Hari Libur:

```
Tech Stack:

- Backend: Django 5.2, Python 3.12+
- Frontend: HTMX + Tailwind CSS 4.x + shadcn/ui 5.x
- Database: PostgreSQL
- Package Manager: UV

Django App:

- Module: pengaturan (app/pengaturan/) — UPDATE existing app
- Menambahkan model HariLibur, form, service, views, URLs, templates

Database Schema & Tables:

- Schema: pengaturan (sudah ada, dibuat di migration 0002)
- Table: pengaturan.hari_libur (NEW)

Table: pengaturan.hari_libur [NEW]
├── id          : UUIDField (PK, default=uuid.uuid4)
├── tanggal     : DateField (required)
├── nama_libur  : CharField (max_length=255, required)
├── jenis_libur : CharField (max_length=20, choices=JenisLibur, required)
├── created_at  : DateTimeField (auto_now_add)
└── updated_at  : DateTimeField (auto_now)

Catatan: TANPA soft delete (hard delete langsung). TANPA UniqueConstraint (duplikasi tanggal dibolehkan).

Choices: JenisLibur (TextChoices)
├── NASIONAL  → "Hari Libur Nasional"
├── BERSAMA   → "Cuti Bersama"
└── KHUSUS    → "Libur Khusus"

Flow:

1. Halaman Utama (/pengaturan/kalender-hari-libur/):
   - View: hari_libur_list (FBV)
   - Template: pengaturan/hari_libur/list.html
   - Service method: HariLiburService.get_list_by_year(year)
   - Service method: HariLiburService.get_calendar_data(year)
   - Components: card, select (dropdown tahun), table, badge (jenis libur), btn
   - Actions:
     - Pilih tahun dari dropdown → reload tabel + kalender
       hx-get="/pengaturan/kalender-hari-libur/?tahun={value}" hx-target="#content-area" hx-swap="innerHTML"
     - Navigasi bulan (prev/next) → JavaScript DOM geser ke bulan sebelumnya/berikutnya (tanpa request server)
     - Klik "Tambah Hari Libur" → navigate ke /pengaturan/kalender-hari-libur/create/
     - Klik Edit → navigate ke /pengaturan/kalender-hari-libur/<id>/edit/
     - Klik Delete → load modal konfirmasi
       hx-get="/pengaturan/kalender-hari-libur/<id>/delete/" hx-target="#modal-container" hx-swap="innerHTML"

   Kalender Visual (detail):
   - Layout: 12 bulan ditampilkan dalam grid 4x3 (4 kolom, 3 baris)
   - Setiap bulan: grid 7 kolom (Sen-Min) x 5-6 baris (minggu)
   - Tanggal hari libur diberi background warna sesuai jenis:
     - NASIONAL → bg-error (merah)
     - BERSAMA → bg-warning (oranye)
     - KHUSUS → bg-info (biru)
   - Hover tanggal libur: tooltip dengan nama_libur
   - Navigasi: tombol prev/next bulan untuk mobile view (JS only, geser 1 bulan)
   - Desktop: tampil semua 12 bulan sekaligus

2. Create Hari Libur (/pengaturan/kalender-hari-libur/create/):
   - View: hari_libur_create (FBV)
   - Template: pengaturan/hari_libur/form.html (shared create/edit)
   - Service method: HariLiburService.create(data)
   - Components: card, fieldset, input (date), input (text), select, btn
   - Actions:
     - Submit form → HTMX POST, on success HX-Redirect ke list
       hx-post="/pengaturan/kalender-hari-libur/create/" hx-target="#form-container" hx-swap="innerHTML"
     - Klik Batal → navigate ke list

3. Edit Hari Libur (/pengaturan/kalender-hari-libur/<uuid:id>/edit/):
   - View: hari_libur_edit (FBV)
   - Template: pengaturan/hari_libur/form.html (shared create/edit)
   - Service method: HariLiburService.get_by_id(id), HariLiburService.update(instance, data)
   - Components: card, fieldset, input (date), input (text), select, btn
   - Actions:
     - Submit form → HTMX POST, on success HX-Redirect ke list
       hx-post="/pengaturan/kalender-hari-libur/<id>/edit/" hx-target="#form-container" hx-swap="innerHTML"
     - Klik Batal → navigate ke list

4. Delete Hari Libur (/pengaturan/kalender-hari-libur/<uuid:id>/delete/):
   - View: hari_libur_delete (FBV)
   - Template: pengaturan/hari_libur/_delete_modal.html (HTMX modal)
   - Service method: HariLiburService.delete(instance)
   - Components: modal (dialog), btn
   - Actions:
     - GET → render delete confirmation modal
     - POST → hard delete, HX-Redirect ke list dengan success message
       hx-post="/pengaturan/kalender-hari-libur/<id>/delete/" hx-target="body"
     - Klik Batal → close modal (JavaScript)

Integration Points:

1. Sidebar Menu (via seed migration):
   - Perubahan: Tambah MenuItem "Kalender & Hari Libur" di sidebar
   - Posisi: Di bawah group "Cuti" (parent = Cuti group), sort_order = 1 (setelah Jenis Cuti)
   - Akses: url_name = 'pengaturan:hari_libur:list'
   - Permission: 'pengaturan.view_harilibur'
   - Implementasi: Seed data di migration XXXX_seed_hari_libur_menu.py

2. Halaman Jenis Cuti (app/pengaturan/templates/pengaturan/jenis_cuti/list.html):
   - Perubahan: Tambah link/tombol "Lihat Kalender Hari Libur" di atas tabel atau di section info
   - Posisi: Di bawah judul halaman, sebelum tabel jenis cuti
   - Akses: {% url 'pengaturan:hari_libur:list' %}
   - Permission: tampilkan hanya jika user has_perm('pengaturan.view_harilibur')

Layout Tampilan:

1. Halaman Utama (/pengaturan/kalender-hari-libur/) [NEW]:

   Desktop (≥1024px):
   ┌──────────────────────────────────────────────────────────────────────────┐
   │ Header (navbar)                                                         │
   │ [☰ Menu]  [Logo App]                       [🔔 Notif] [👤 User ▼]     │
   ├─────────────┬────────────────────────────────────────────────────────────┤
   │ Sidebar     │ Main Content                                              │
   │             │                                                           │
   │ ┌─────────┐ │ Breadcrumb: Pengaturan > Cuti > Kalender & Hari Libur     │
   │ │Pengatur-│ │                                                           │
   │ │  an     │ │ ┌─ Page Header ───────────────────────────────────────┐   │
   │ │ Umum    │ │ │ Kalender & Hari Libur          [+ Tambah Hari Libur]│   │
   │ │ Cuti    │ │ └─────────────────────────────────────────────────────┘   │
   │ │  Jenis  │ │                                                           │
   │ │► Kalen- │ │ Tahun: [2026 ▼]                                          │
   │ │  der    │ │                                                           │
   │ │ SDM     │ │ ┌─ Kalender Visual (grid 4x3) ────────────────────────┐   │
   │ │         │ │ │ ┌─ Jan ────┐ ┌─ Feb ────┐ ┌─ Mar ────┐ ┌─ Apr ──┐ │   │
   │ │         │ │ │ │Sn Se Ra.│ │Sn Se Ra.│ │Sn Se Ra.│ │Sn Se R.│ │   │
   │ │         │ │ │ │ 1  2  3 │ │    1  2 │ │    1  2 │ │    1   │ │   │
   │ │         │ │ │ │.. [17]  │ │.. .. .. │ │.. .. .. │ │.. ..   │ │   │
   │ │         │ │ │ │merah=nas│ │         │ │         │ │        │ │   │
   │ │         │ │ │ └─────────┘ └─────────┘ └─────────┘ └────────┘ │   │
   │ │         │ │ │ ┌─ Mei ────┐ ┌─ Jun ────┐ ┌─ Jul ────┐ ┌─ Agu ─┐ │   │
   │ │         │ │ │ │ ...      │ │ ...      │ │ ...      │ │ ...   │ │   │
   │ │         │ │ │ └─────────┘ └─────────┘ └─────────┘ └────────┘ │   │
   │ │         │ │ │ ┌─ Sep ────┐ ┌─ Okt ────┐ ┌─ Nov ────┐ ┌─ Des ─┐ │   │
   │ │         │ │ │ │ ...      │ │ ...      │ │ ...      │ │ ...   │ │   │
   │ │         │ │ │ └─────────┘ └─────────┘ └─────────┘ └────────┘ │   │
   │ │         │ │ └──────────────────────────────────────────────────┘   │
   │ │         │ │ Legenda: ■ merah=Nasional ■ oranye=Bersama ■ biru=Khusus│
   │ │         │ │                                                           │
   │ │         │ │ ┌─ Tabel Hari Libur ──────────────────────────────────┐   │
   │ │         │ │ │ ┌────┬────────────┬────────────────┬─────────┬────┐ │   │
   │ │         │ │ │ │ No │ Tanggal    │ Nama Libur     │ Jenis   │Aksi│ │   │
   │ │         │ │ │ ├────┼────────────┼────────────────┼─────────┼────┤ │   │
   │ │         │ │ │ │ 1  │ 01 Jan '26 │ Tahun Baru     │badge-err│ ✎ ✕│ │   │
   │ │         │ │ │ │ 2  │ 17 Agt '26 │ Kemerdekaan RI │badge-err│ ✎ ✕│ │   │
   │ │         │ │ │ │ 3  │ 26 Des '26 │ Cuti Bersama   │badge-wrn│ ✎ ✕│ │   │
   │ │         │ │ │ └────┴────────────┴────────────────┴─────────┴────┘ │   │
   │ │         │ │ └─────────────────────────────────────────────────────┘   │
   │ │         │ │                                                           │
   │ └─────────┘ │ Footer: © 2026 App Name v1.0                             │
   ├─────────────┴────────────────────────────────────────────────────────────┤
   │ Catatan: Sidebar = drawer (shadcn/ui), ► = menu aktif                      │
   └──────────────────────────────────────────────────────────────────────────┘

   Mobile (<768px):
   ┌──────────────────────────┐
   │ [☰]  [Logo]     [👤]    │
   ├──────────────────────────┤
   │ Pengaturan > Kalender    │
   ├──────────────────────────┤
   │ Kalender & Hari Libur    │
   │              [+ Tambah]  │
   ├──────────────────────────┤
   │ Tahun: [2026 ▼]          │
   │                          │
   │ ┌─ Kalender (1 bulan) ─┐ │
   │ │ [◀] Januari 2026 [▶] │ │
   │ │ Sn Se Ra Ka Ju Sa Mi  │ │
   │ │        1  2  3  4  5  │ │
   │ │  6  7  8 ...     [17] │ │
   │ └──────────────────────┘ │
   │                          │
   │ ┌── Card ──────────────┐ │
   │ │ 01 Jan 2026          │ │
   │ │ Tahun Baru Masehi    │ │
   │ │ badge-error Nasional  │ │
   │ │ [Edit] [Hapus]       │ │
   │ └──────────────────────┘ │
   │ ┌── Card ──────────────┐ │
   │ │ ...                  │ │
   │ └──────────────────────┘ │
   ├──────────────────────────┤
   │ © 2026 App Name v1.0    │
   └──────────────────────────┘

   Catatan responsif:
   - Sidebar: desktop = drawer permanent, mobile = drawer overlay (toggle via ☰)
   - Kalender: desktop tampil 12 bulan grid 4x3, mobile tampil 1 bulan dengan navigasi prev/next (JS)
   - Tabel → card di mobile
   - Hover tooltip (nama libur) di desktop, tidak ada di mobile (info sudah di card)

2. Halaman Jenis Cuti (/pengaturan/jenis-cuti/) [UPDATE]:

   Desktop (≥1024px):
   ┌──────────────────────────────────────────────────────────────────────────┐
   │ Header (navbar)                                                         │
   │ [☰ Menu]  [Logo App]                       [🔔 Notif] [👤 User ▼]     │
   ├─────────────┬────────────────────────────────────────────────────────────┤
   │ Sidebar     │ Main Content                                              │
   │             │                                                           │
   │ ┌─────────┐ │ Breadcrumb: Pengaturan > Cuti > Jenis Cuti                │
   │ │Pengatur-│ │                                                           │
   │ │  an     │ │ ┌─ Page Header ───────────────────────────────────────┐   │
   │ │ Umum    │ │ │ Jenis Cuti                          [+ Tambah Jenis]│   │
   │ │ Cuti    │ │ └─────────────────────────────────────────────────────┘   │
   │ │► Jenis  │ │                                                           │
   │ │  Kalen- │ │ ┌─ Link Kalender ──────────────────────────────(NEW)──┐   │
   │ │  der    │ │ │ 📅 Lihat Kalender Hari Libur →                      │   │
   │ │ SDM     │ │ └─────────────────────────────────────────────────────┘   │
   │ │         │ │                                                           │
   │ │         │ │ ┌─ Tabel Jenis Cuti ──────────────────────────────────┐   │
   │ │         │ │ │ ┌────┬────────────────┬──────────┬─────────┬──────┐ │   │
   │ │         │ │ │ │ No │ Nama Jenis     │ Kuota    │ Status  │ Aksi │ │   │
   │ │         │ │ │ ├────┼────────────────┼──────────┼─────────┼──────┤ │   │
   │ │         │ │ │ │ 1  │ Cuti Tahunan   │ 12 hari  │badge-ok │ ✎ ✕  │ │   │
   │ │         │ │ │ │ 2  │ Cuti Sakit     │ Unlim.   │badge-ok │ ✎ ✕  │ │   │
   │ │         │ │ │ │ 3  │ Cuti Melahir.  │ 90 hari  │badge-ok │ ✎ ✕  │ │   │
   │ │         │ │ │ └────┴────────────────┴──────────┴─────────┴──────┘ │   │
   │ │         │ │ │                                                      │   │
   │ │         │ │ │ [Pagination: « 1 2 3 ... »]                         │   │
   │ │         │ │ └─────────────────────────────────────────────────────┘   │
   │ │         │ │                                                           │
   │ └─────────┘ │ Footer: © 2026 App Name v1.0                             │
   └─────────────┴────────────────────────────────────────────────────────────┘

   Perubahan di halaman ini:
   - (NEW) Link "Lihat Kalender Hari Libur" — card/banner di bawah page header, sebelum tabel
     - Akses: {% url 'pengaturan:hari_libur:list' %}
     - Tampil hanya jika user has_perm('pengaturan.view_harilibur')

3. Form Create/Edit (/pengaturan/kalender-hari-libur/create/) [NEW]:

   Desktop (≥1024px):
   ┌──────────────────────────────────────────────────────────────────────────┐
   │ Header (navbar)                                                         │
   │ [☰ Menu]  [Logo App]                       [🔔 Notif] [👤 User ▼]     │
   ├─────────────┬────────────────────────────────────────────────────────────┤
   │ Sidebar     │ Main Content                                              │
   │             │                                                           │
   │ ┌─────────┐ │ Breadcrumb: Pengaturan > Kalender & Hari Libur > Tambah   │
   │ │Pengatur-│ │                                                           │
   │ │  an     │ │ ┌─ Page Header ───────────────────────────────────────┐   │
   │ │ Umum    │ │ │ Tambah Hari Libur                                   │   │
   │ │► Cuti   │ │ └─────────────────────────────────────────────────────┘   │
   │ │ SDM     │ │                                                           │
   │ │         │ │ ┌─ Form Card ─────────────────────────────────────────┐   │
   │ │         │ │ │ ┌─ Fieldset ──────────────────────────────────────┐ │   │
   │ │         │ │ │ │ Tanggal:      [📅 dd/mm/yyyy ............]     │ │   │
   │ │         │ │ │ │ Nama Libur:   [.............................]   │ │   │
   │ │         │ │ │ │ Jenis Libur:  [Pilih jenis ▼ .............]   │ │   │
   │ │         │ │ │ └────────────────────────────────────────────────┘ │   │
   │ │         │ │ │                                                    │   │
   │ │         │ │ │                          [Batal]  [Simpan]         │   │
   │ │         │ │ └─────────────────────────────────────────────────────┘   │
   │ │         │ │                                                           │
   │ └─────────┘ │ Footer: © 2026 App Name v1.0                             │
   └─────────────┴────────────────────────────────────────────────────────────┘

4. Modal Delete (overlay di atas halaman aktif):

   ┌───────────────────────────────────┐
   │ ✕  Konfirmasi Hapus               │
   ├───────────────────────────────────┤
   │                                   │
   │ Apakah Anda yakin ingin menghapus │
   │ hari libur "Tahun Baru Masehi"?   │
   │                                   │
   │            [Batal]  [Hapus]       │
   └───────────────────────────────────┘

Analisis Dampak:

A. Kontradiksi Business Flow:

1. Flow Cuti (modul pengaturan — JenisCuti, kuota cuti):
   - Flow existing: Modul pengaturan mengelola JenisCuti dengan kuota per tahun. Cuti karyawan dihitung berdasarkan JenisCuti
   - Relasi dengan task: HariLibur adalah data referensi kalender, BUKAN mengurangi kuota cuti — keduanya independent
   - Kontradiksi: tidak ada — HariLibur hanya data referensi (tanggal merah), tidak mengubah logic perhitungan cuti
   - Status: aman

2. Flow Absensi (jika ada modul absensi yang cek hari kerja):
   - Flow existing: Dicek apakah ada modul/service yang menghitung hari kerja atau validasi absensi berdasarkan hari libur
   - Relasi dengan task: Jika ada, HariLibur bisa jadi sumber data hari libur untuk kalkulasi
   - Kontradiksi: tidak ada saat ini — task ini hanya CRUD data, belum integrasi ke modul lain. Integrasi bisa ditambahkan nanti sebagai task terpisah
   - Status: aman — perlu dicatat untuk future integration

B. Dampak Teknis:

1. Halaman Jenis Cuti (app/pengaturan/templates/pengaturan/jenis_cuti/list.html):
   - File terdampak: app/pengaturan/templates/pengaturan/jenis_cuti/list.html
   - Jenis dampak: shared template — tambah link ke fitur baru
   - Detail: Menambahkan banner "Lihat Kalender Hari Libur" di halaman list Jenis Cuti. Perubahan hanya menambah elemen baru, tidak mengubah/menghapus elemen existing
   - Mitigasi: Elemen ditambahkan sebelum tabel (bukan mengganti), dibungkus permission check
   - Status: aman — hanya tambahan, tidak mengubah flow existing

2. URL pengaturan (app/pengaturan/urls/__init__.py):
   - File terdampak: app/pengaturan/urls/__init__.py
   - Jenis dampak: URL conflict — tambah include URL baru
   - Detail: Menambahkan path 'kalender-hari-libur/' — dicek tidak ada URL existing yang menggunakan prefix ini
   - Mitigasi: Menggunakan prefix unik 'kalender-hari-libur/' yang tidak bentrok dengan URL existing ('jenis-cuti/', dll)
   - Status: aman — tidak ada conflict

3. Model pengaturan (app/pengaturan/models/__init__.py):
   - File terdampak: app/pengaturan/models/__init__.py
   - Jenis dampak: model dependency — tambah export model baru
   - Detail: Menambahkan export HariLibur di __init__.py. Model baru tidak mengubah model existing
   - Mitigasi: Hanya menambah import baru, tidak mengubah import existing
   - Status: aman — model baru independent, tidak ada FK ke model existing yang bisa trigger cascade

Kesimpulan: Tidak ada kontradiksi bisnis — HariLibur adalah data referensi independent yang tidak mengubah flow cuti atau absensi existing. Dampak teknis semua aman — perubahan di file existing hanya berupa penambahan (import, URL include, link) tanpa mengubah logic yang sudah berjalan.

Architecture:

1. Model (HariLibur):
   - File: app/pengaturan/models/hari_libur.py
   - db_table = 'pengaturan"."hari_libur'
   - TANPA QuerySet custom (tidak ada soft delete)
   - TextChoices class JenisLibur didefinisikan di file yang sama
   - ordering = ['tanggal']

2. Forms (Class-Based):
   - File: app/pengaturan/forms/hari_libur.py
   - HariLiburForm: ModelForm untuk create/edit
   - Fields: tanggal, nama_libur, jenis_libur
   - Widget: DateInput (type="date"), TextInput, Select
   - Validasi: required fields (handled by ModelForm)

3. Services (Class-Based):
   - File: app/pengaturan/services/hari_libur.py
   - HariLiburService:
     - get_list_by_year(year: int) -> QuerySet — filter by tahun
     - get_calendar_data(year: int) -> dict — data kalender 12 bulan
     - get_by_id(id: UUID) -> HariLibur — single instance (raise 404 jika tidak ada)
     - create(data: dict) -> HariLibur — buat data baru dari form.cleaned_data
     - update(instance: HariLibur, data: dict) -> HariLibur — update instance
     - delete(instance: HariLibur) -> None — hard delete

4. Views (Function-Based):
   - File: app/pengaturan/views/hari_libur.py
   - Decorator: @permission_required_or_superuser
   - Views:
     - hari_libur_list: GET list + kalender, parameter ?tahun=YYYY
     - hari_libur_create: GET/POST form create
     - hari_libur_edit: GET/POST form edit
     - hari_libur_delete: GET modal / POST delete
   - Permission mapping:
     - list → 'pengaturan.view_harilibur'
     - create → 'pengaturan.add_harilibur'
     - edit → 'pengaturan.change_harilibur'
     - delete → 'pengaturan.delete_harilibur'

5. URLs:
   - File: app/pengaturan/urls/hari_libur.py
   - app_name = 'hari_libur'
   - Patterns:
     - '' → hari_libur_list (name='list')
     - 'create/' → hari_libur_create (name='create')
     - '<uuid:id>/edit/' → hari_libur_edit (name='edit')
     - '<uuid:id>/delete/' → hari_libur_delete (name='delete')
   - Register di pengaturan/urls/__init__.py:
     - path('kalender-hari-libur/', include('pengaturan.urls.hari_libur'))

6. Templates:
   - Lokasi: app/pengaturan/templates/pengaturan/hari_libur/
   - list.html — extends base, kalender visual + dropdown tahun + tabel + tombol tambah
   - _table.html — partial tabel HTMX (kolom: No, Tanggal, Nama Libur, Jenis Libur, Aksi) — partial karena ada filter tahun via HTMX
   - _calendar.html — partial kalender visual 12 bulan (grid 4x3)
   - form.html — extends base, shared form create/edit dengan fieldset
   - _delete_modal.html — dialog modal konfirmasi delete
   - Warna badge & kalender:
     - NASIONAL → badge-error / bg-error (merah)
     - BERSAMA → badge-warning / bg-warning (oranye)
     - KHUSUS → badge-info / bg-info (biru)

7. Migration:
   - CreateModel HariLibur (auto-generated)
   - Seed MenuItem "Kalender & Hari Libur":
     - parent = Cuti group (sudah ada dari migration sebelumnya)
     - url_name = 'pengaturan:hari_libur:list'
     - permission = 'pengaturan.view_harilibur'
     - sort_order = 1

File Changes:
├── app/pengaturan/                          # UPDATE existing app
│   ├── models/
│   │   ├── __init__.py                      # UPDATE: export HariLibur
│   │   └── hari_libur.py                    # NEW: Model HariLibur + JenisLibur
│   ├── forms/
│   │   ├── __init__.py                      # UPDATE: export HariLiburForm
│   │   └── hari_libur.py                    # NEW: HariLiburForm
│   ├── services/
│   │   ├── __init__.py                      # UPDATE: export HariLiburService
│   │   └── hari_libur.py                    # NEW: HariLiburService
│   ├── views/
│   │   ├── __init__.py                      # UPDATE: export view functions
│   │   └── hari_libur.py                    # NEW: CRUD views (FBV)
│   ├── urls/
│   │   ├── __init__.py                      # UPDATE: include hari_libur urls
│   │   └── hari_libur.py                    # NEW: URL patterns
│   ├── templates/pengaturan/hari_libur/
│   │   ├── list.html                        # NEW: halaman utama (kalender + tabel)
│   │   ├── _table.html                      # NEW: partial tabel HTMX (ada filter tahun)
│   │   ├── _calendar.html                   # NEW: partial kalender visual (ada filter tahun)
│   │   ├── form.html                        # NEW: form create/edit
│   │   └── _delete_modal.html               # NEW: modal konfirmasi delete
│   └── migrations/
│       ├── XXXX_create_hari_libur.py         # NEW: auto-generated
│       └── XXXX_seed_hari_libur_menu.py      # NEW: seed menu item

Catatan Migration:

- Schema pengaturan sudah ada dari migration 0002
- Seed MenuItem "Kalender & Hari Libur":
  - parent: Cuti group (dari migration sebelumnya)
  - url_name: 'pengaturan:hari_libur:list'
  - permission: 'pengaturan.view_harilibur'
  - sort_order: 1 (setelah Jenis Cuti sort_order=0)
```
