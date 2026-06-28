# /imp.prototype — Frontend Prototype Command (Production-Ready Mock)

Bikin prototype frontend (client-side only) untuk fitur: $ARGUMENTS

> **Tujuan**: validasi flow & UX ke stakeholder SEBELUM backend siap **DAN** hasilkan API contract yang langsung bisa di-implement BE. Prototype WAJIB **production-ready** — saat backend siap, integrasi = ganti env flag + hapus mock, BUKAN refactor komponen.
>
> **6 Aturan Inti** (jangan ditawar):
> 1. **Backend asli TIDAK BOLEH** disentuh — no new route/view/controller di BE. Mock di client saja.
> 2. **API client layer terpisah** dari komponen/template. SPA: komponen import dari `@/api/<resource>` (TIDAK PERNAH dari `@/mocks/`). HTML native: komponen tetap pakai `fetch()` standar, tapi mock di-intercept di `window.fetch` override (di `public/js/api/client.js`) — TIDAK ada akses langsung ke mock module dari template. Toggle mock/real via env flag (lihat tabel env var per stack di bawah).
> 3. **Reusable component WAJIB** — audit komponen existing sebelum implementasi, listing eksplisit di plan, komponen baru harus reusable (3 use-case justifikasi) + ditempatkan di folder shared (SPA: `src/components/ui/`; Laravel: `resources/views/components/`; Django: `templates/components/`).
> 4. **API contract via Zod schema** → auto-generate OpenAPI YAML. Single source of truth untuk validation runtime + TS types + spec BE.
> 5. **URL pattern konsisten**: `/api/v1/<resource>` plural + kebab-case path + **camelCase body** + HTTP verb sesuai semantik.
> 6. **Business rules = source of truth** (Fase 3.5): rule express-able masuk Zod `.refine()`, rule prose-only masuk `docs/shared/business-rules.md`. BE wajib enforce + port contract tests.
>
> **Env var per stack** (pakai convention native masing-masing — bukan hardcoded `VITE_*`):
>
> | Stack                    | Toggle env var         | Base URL env var          | Catatan                              |
> |--------------------------|------------------------|---------------------------|--------------------------------------|
> | React + Vite             | `VITE_USE_MOCK`        | `VITE_API_BASE_URL`       | Access: `import.meta.env.VITE_*`     |
> | Next.js (App/Pages)      | `NEXT_PUBLIC_USE_MOCK` | `NEXT_PUBLIC_API_BASE_URL`| Access: `process.env.NEXT_PUBLIC_*`  |
> | Vue + Vite               | `VITE_USE_MOCK`        | `VITE_API_BASE_URL`       | Access: `import.meta.env.VITE_*`     |
> | Svelte + Vite/SvelteKit  | `VITE_USE_MOCK` / `PUBLIC_USE_MOCK` | `VITE_API_BASE_URL` / `PUBLIC_API_BASE_URL` | SvelteKit pakai `PUBLIC_*` prefix |
> | Tauri (frontend = Vite)  | `VITE_USE_MOCK`        | `VITE_API_BASE_URL`       | Same as Vite                         |
> | HTML native (Blade/Django/HTMX) | `window.USE_MOCK` via meta tag | inline `<meta>` content | `<meta name="use-mock" content="true">` di layout |
>
> Banner UX: text **fixed** = `🧪 PROTOTYPE — Mock active` (tanpa env var di banner — env var adalah implementation detail).
>
> **Status Indicator per Halaman** (WAJIB di-generate): banner punya 3 status development yang di-resolve dari route aktif (pathname). Visual: segitiga kecil pojok kiri-atas (clip-path polygon) — klik untuk toggle label, label auto-hide 4 detik (countdown bar). Ini cara tim dev tau **mana yang siap di-handover ke BE**, **mana yang masih iterasi**, dan **mana yang sudah live**.
>
> | Status | Label                    | Warna (Tailwind)              | Arti                                                              |
> |--------|--------------------------|-------------------------------|-------------------------------------------------------------------|
> | 🟡     | In Progress              | `bg-amber-400 text-slate-900`  | UI masih iterasi — JANGAN di-handover ke BE                       |
> | 🔵     | Ready for Development    | `bg-blue-500 text-white`       | UI final, spec di `business-rules.md` final → BE bisa mulai implement |
> | 🟢     | Selesai Develop          | `bg-emerald-500 text-white`    | BE sudah implement & live, prototype tinggal placeholder           |
>
> Warna boleh disesuaikan dengan **design token project** kalau project sudah punya color system custom (mis. `bg-djka-accent` di project DJKA). Yang **fixed**: 3 status + label + segitiga visual + auto-hide pattern.
>
> Mapping pathname → status di file **config terpisah** (`src/config/page-status.ts` untuk SPA atau `public/js/config/page-status.js` untuk HTML native), supaya dev mudah update tanpa edit komponen.
>
> **Output Artifacts** (yang akan dihasilkan akhir prototype — **path tergantung stack**: SPA = `src/*` + `.ts/.tsx/.vue/.svelte`; HTML native Laravel = `public/js/*` + `.js`, Django = `static/js/*` + `.js`):
>
> | File / Folder (SPA path)                          | Equivalent HTML native           | Owner              | Tujuan                                                          |
> |---------------------------------------------------|----------------------------------|--------------------|------------------------------------------------------------------|
> | `src/api/<resource>.{ts,js}`                      | `public/js/api/<resource>.js` (Laravel) / `static/js/api/<resource>.js` (Django) | Agent | API client wrapper (toggle mock/real) |
> | `src/mocks/<resource>.mock.{ts,js}`               | `public/js/mocks/<resource>.js` / `static/js/mocks/<resource>.js` | Agent | Mock + enforce business rules |
> | `src/schemas/<resource>.{ts,js}`                  | `public/js/schemas/<resource>.js` / `static/js/schemas/<resource>.js` | Agent | Zod schema (source of truth — Fase 4) |
> | `src/schemas/session.{ts,js}`                     | `public/js/schemas/session.js` / `static/js/schemas/session.js` | Agent | Zod `SessionSchema`, `SessionUserSchema`, `LoginInputSchema` (auth contract) |
> | `src/api/session.{ts,js}`                         | `public/js/api/session.js` / `static/js/api/session.js` | Agent | Session manager: `login`/`logout`/`refresh`/`getCurrentUser`/`hasPermission` |
> | `src/mocks/session.mock.{ts,js}`                  | `public/js/mocks/session.js` / `static/js/mocks/session.js` | Agent | Mock fixtures: minimum 1 account per role + helper `loginAs(role)` |
> | `src/stores/session.{ts,js}` (Zustand/Pinia/Svelte store) | inline `window.__session` + `prototype:session-change` event | Agent | Reactive session state untuk komponen (SPA only — HTML native pakai event) |
> | `src/components/ui/<NewComponent>.{tsx,vue,svelte}` | `resources/views/components/<x-name>.blade.php` (Laravel) / `templates/components/<name>.html` (Django) | Agent | Komponen baru reusable (justifikasi 3 use-case di plan) |
> | `src/components/ui/PrototypeBanner.{tsx,vue,svelte}` | `public/js/prototype-banner.js` + render di base layout | Agent | Status indicator per halaman (3 status: In Progress / Ready for Development / Selesai Develop) |
> | `src/config/page-status.{ts,js}` | `public/js/config/page-status.js` | Agent | Mapping pathname → status (data untuk PrototypeBanner) |
> | `scripts/generate-openapi.{ts,js}`                | sama                             | Agent              | Generator OpenAPI dari Zod schemas                               |
> | `docs/shared/openapi.yaml`                        | sama                             | Generated (script) | API contract (spec untuk BE implement)                           |
> | `docs/shared/business-rules.md`                   | sama                             | Command (Fase 3.5) | Business rules contract (state, permission, edge case, tests)    |
> | `test/contract/<resource>.contract.spec.{ts,js}`  | sama                             | Agent              | Portable test cases (BE port + run terhadap endpoint asli)       |
> | `.env.example` (update)                           | meta tag di layout (Laravel/Django) | Agent           | Toggle env var + base URL                                        |
> | `docs/devlogs/<branch>.md`                        | sama                             | Command (Fase 9)   | Devlog + section "Integrasi ke Backend Asli"                     |
>
> Saat BE siap: switch env flag → semua artifact tetap di-keep, **cuma folder `mocks/` yang di-hapus** (`src/mocks/` untuk SPA atau `public/js/mocks/` & `static/js/mocks/` untuk HTML native). `business-rules.md` jadi reference resmi production (update status `Prototype` → `Production`). **Session storage**: ganti `localStorage` key `__prototype_session` di `src/api/session.ts` dengan httpOnly cookie (BE set saat login + read setiap request) + CSRF token — function signature `getCurrentUser()` / `hasPermission()` TIDAK berubah, komponen tetap pakai pattern yang sama. **PrototypeBanner + page-status**: hapus dari layout kalau **semua halaman** status sudah `done` (BE implement & live). Kalau masih ada halaman status `progress` / `ready`, banner di-keep — tim dev butuh visual indicator status per halaman.

## Fase 1 — Eligibility Check & Persiapan

1. **Eligibility check** — baca CLAUDE.md + cek stack:
   - **AKTIF**: Next.js, React + Vite SPA, Capacitor, Tauri WebView, Django/Laravel + template engine, HTMX
   - **NONAKTIF**: Django/Laravel API-only (DRF/API resource murni), Python/PHP/ExpressJS API-only, Rust non-Tauri
   - Jika NONAKTIF → **STOP**: "Project backend-only. `/imp.prototype` butuh layer client-side. Gunakan `/imp.dev` untuk task backend."

2. **Guard input**: $ARGUMENTS kosong → `AskUserQuestion` minta deskripsi fitur.

3. Load skill `branch-setup`:
   - **Tipe branch**: `prototype` (custom prefix — tegas dipisah dari production)
   - **Lanjut branch aktif**: hanya jika branch aktif sudah `prototype/*`
   - **Base branch**: current

4. Baca CLAUDE.md untuk pahami konvensi project (stack, package manager, UI library, struktur folder, naming convention).

5. **Tentukan agent berdasarkan stack** (untuk minimalisir kebingungan AI — pisah SPA vs HTML native):
   → **Stack SPA / framework modern** (React + Vite, Next.js, Vue, Svelte, Tauri WebView):
     → Gunakan agent **`frontend-prototype-engineer`** (TypeScript-first, Zod + zodResolver, RHF, mock di `src/mocks/`)
   → **Stack HTML native / server-rendered** (Laravel Blade, Django template, HTMX, vanilla HTML + Alpine.js):
     → Gunakan agent **`html-prototype-engineer`** (JS native intercept fetch/HTMX, Zod schema di-bundle untuk runtime + bridge ke HTML5 validation)
   → **Tidak yakin / project hybrid**: cek dominant pattern di project (kalau lebih banyak `.tsx`/`.jsx` → SPA agent; kalau lebih banyak `.blade.php`/`.html` template Django → HTML agent).

6. **Tentukan path berdasarkan kompleksitas prototype** (proporsional — jangan force semua fase untuk prototype kecil):
   → **Fast path** (1 halaman, 1 resource, ≤1 form, no state management baru):
     - Skip Fase 3 estimasi formal (pakai default latency)
     - Skip Fase 5 plan formal — cukup tampilkan ringkasan via `AskUserQuestion` mengikuti minimum section dari skill `sop-plan-prototype` (Reuse + Baru + URL/Contract + File Changes)
     - Skip quality check tier (cuma self-review)
     - Tetap WAJIB: eligibility, reusable audit (Fase 2), API contract + Zod (Fase 4), implementasi production-ready (Fase 6+7), generate OpenAPI (Fase 8), devlog (Fase 9)
     - Alur: eligibility → reusable audit → contract design → ringkasan + approval → implementasi → verify → commit
   → **Standard path** (2-4 halaman, 1-2 resource, multi-form): workflow lengkap Fase 1-9, plan WAJIB pakai skill `sop-plan-prototype` (semua section base), quality check via `code-reviewer`
   → **Full path** (5+ halaman, multi-resource, butuh state management baru/global store/complex routing): workflow lengkap + plan WAJIB pakai skill `sop-plan-prototype` + `sop-plan-prototype-lengkap` (ASCII wireframe per halaman + animation spec detail) + parallel quality check (`code-reviewer` + agent prototype yang dipilih untuk review fokus reusability & a11y)

## Fase 2 — Reusable Component Audit (WAJIB — STRICT)

7. **Audit komponen existing**:
   - Baca section **Shared UI Components** di CLAUDE.md → catat SEMUA komponen reusable yang tersedia (button, input, modal, table, card, form-field, dll).
   - Cari folder `src/components/ui/` (atau `components/ui/`, `resources/js/Components/`, `src/lib/components/`, `resources/views/components/` Blade, `templates/components/` Django — sesuai konvensi project) → Read isi-nya, catat props & variant.
   - Cek UI library yang terinstall (DaisyUI, Shadcn, Material, dll) → load skill (`daisyui-patterns`, `tailwindcss-patterns`).

8. **Audit pola UI existing** (referensi style):
   - Dari Module Map: cari **1-2 halaman existing paling mirip** dengan fitur target → Read sebagai referensi layout/spacing/animasi/naming.
   - Catat: warna primer, ukuran spacing, font scale, animation pattern.
   - **DILARANG invent style baru** kalau sudah ada pola.

9. Jika **tidak ada referensi sama sekali** (project baru):
   - `AskUserQuestion`:
     - (a) User upload screenshot/URL acuan
     - (b) Pakai design system default project (DaisyUI/Tailwind/Shadcn — yang terinstall)
     - (c) Cancel — buat 1 halaman acuan dulu lewat `/imp.dev`

## Fase 3 — Estimasi Mock & Skenario Error

10. **Inventaris interaksi async**: form submit, fetch list/detail, upload, auth, heavy operation.

11. **Estimasi timeout realistis** (baseline — adjust per fitur):

   | Jenis operasi                          | Latency mock |
   |----------------------------------------|--------------|
   | Read ringan (list ≤20 item, no join)   | 200–400ms    |
   | Read kompleks (join/filter/aggregate)  | 600–1000ms   |
   | Write (POST/PUT/PATCH)                 | 500–900ms    |
   | Delete                                 | 300–600ms    |
   | Login / auth                           | 800–1200ms   |
   | Upload file (per MB)                   | 1500–3000ms  |
   | Heavy compute (export/report)          | 2000–4000ms  |
   | OTP / email send                       | 1000–1500ms  |

12. **Desain skenario error** per operasi:
    - Validation error (400) — wajib untuk semua write
    - Unauthorized (401) — untuk operasi auth-required
    - Not found (404) — untuk detail/update by ID
    - Server error (500) — random ~5% untuk demo "kalau backend down"

13. Tampilkan tabel estimasi + error scenarios via `AskUserQuestion` → konfirmasi.

## Fase 3.5 — Business Flow Spec Audit (WAJIB — prototype = source of truth)

> **Filosofi**: prototype = source of truth untuk BE. Bug business flow di prototype → ke-bake ke OpenAPI YAML → BE implement spec yang salah → bug masuk production tanpa safety net. Audit ini WAJIB sebelum Zod schema di-design supaya rule express-able masuk schema.
>
> **Output**: (a) plan section "Business Rules & State" + "Session Management" + "User Journey & Flow", (b) file `docs/shared/business-rules.md` (termasuk section Session Management + User Journey & Flow), (c) Zod `.refine()` / `.superRefine()` untuk rule express-able + `SessionSchema` di `src/schemas/session.ts`, (d) test case mock portable untuk BE port, (e) mock user fixtures multi-role di `src/mocks/session.mock.ts`.

### Granularity audit per complexity path (dari Fase 1 langkah 6)

| Sub-audit                          | Fast (Minimal) | Standard            | Full                                          |
|------------------------------------|----------------|---------------------|-----------------------------------------------|
| 1. State inventory + transitions   | State list     | + valid transitions | + DILARANG transitions + state diagram        |
| 2. Domain validation rules         | -              | Cross-field + business constraint | + decision matrix per kombinasi    |
| 3. Permission matrix               | -              | Ringkas (role × action) | Full (role × action × visibility per field) |
| 4. Edge case business              | 1 critical     | 3 cases             | 5+ cases                                      |
| 5. Consistency check modul existing| -              | -                   | WAJIB kalau ada modul mirip                   |
| 6. **Session Management**          | Role list + minimum 1 account per role | + token/refresh + expiry + idle timeout | + multi-tab/device + impersonation + audit log |
| 7. **User Journey & Flow**         | Happy path prose 3-5 step | + Mermaid sequence diagram + 2 alternative flow + 1 decision point | + full journey map + N alternative + decision tree + cross-feature dependency + entry/exit point |

### Workflow audit (semua level)

13a. **AI propose draft conservative** berdasarkan $ARGUMENTS + domain knowledge:
   - State inventory: list state entity (mis. "draft, pending, approved, rejected, expired")
   - Cross-field rules yang umum di domain (mis. "endDate > startDate", "total ≤ stock")
   - Permission default (mis. "admin all, customer read-only kalau ownership")
   - Edge case obvious (mis. "user delete account saat transaksi pending")
   - **Session inventory** (sub-audit ke-6): role list (mis. "admin, staff, customer"), token strategy (JWT 1h expiry + 7d refresh), idle timeout (15 menit default), minimum 1 account per role di mock fixtures (mis. `admin@imp.co.id`, `staff@imp.co.id`, `customer@imp.co.id` — semua password `prototype123` untuk demo)
   - **User Journey draft** (sub-audit ke-7): identifikasi happy path 3-5 step user lalui di fitur ini (mis. "user buka halaman X → klik tombol Y → isi form → submit → redirect ke Z"). Untuk Standard+: identifikasi 2 alternative flow (error, decision point) + entry point (dari mana user akses fitur) + exit point (ke mana setelah selesai). Untuk Full+: cross-feature dependency (mis. "fitur Order butuh fitur Auth + Cart sudah ada").
   - **DILARANG hallucinate** rule yang spesifik domain (mis. business rule industry-specific) — kalau ragu, kosongkan, biar user yang isi.

13b. **`AskUserQuestion`** untuk konfirmasi/koreksi draft:
   - Tampilkan draft per sub-audit dalam format tabel
   - User options: confirm / koreksi / tambah / "tidak applicable" (skip sub-audit ini)
   - Iterasi sampai user puas

13c. **Klasifikasi rule** menjadi 2 bucket:
   - **Express-able di Zod schema** (akan ke `.refine()` / `.superRefine()` di Fase 4):
     - Format/length/enum constraint
     - Cross-field rule (`endDate > startDate`)
     - Conditional required (`if role=admin then approvalNote required`)
   - **Prose-only** (akan ke `business-rules.md`):
     - State transition rules ("pending → approved hanya kalau role admin DAN ada manager approval sebelumnya")
     - Permission matrix kompleks
     - Edge case business + expected behavior
     - Consistency notes dengan modul existing

13d. **Generate `docs/shared/business-rules.md`** dengan format prose markdown terstruktur.

   **Template lengkap ada di skill `sop-plan-prototype-lengkap`** section "Template `docs/shared/business-rules.md` Lengkap (Generated dari Fase 3.5)". Load skill itu untuk dapat template + 3 contoh end-to-end (Login Fast, CRUD Order Standard, Approval Workflow Full).

   **Section yang WAJIB ada** (sesuai granularity level dari tabel di atas):
   - Header (Status, Author, Branch, Last updated)
   - Overview (deskripsi fitur 2-3 kalimat)
   - State Machine (state list + Valid Transitions di Standard+ + DILARANG Transitions di Full)
   - Domain Validation Rules (tabel rule + express-able di Zod marker + lokasi `.refine()`)
   - Permission Matrix (ringkas di Standard, full per-field di Full)
   - **Session Management** (sub-audit ke-6 — WAJIB di semua level):
     - Role list + permission per role (mapping ke Permission Matrix di atas)
     - Session lifecycle: anonymous → authenticated → expired/logged-out (state machine)
     - Token strategy (Standard+): access token JWT format + expiry, refresh token + expiry, refresh flow trigger
     - Idle timeout (Standard+): durasi (mis. 15 menit no activity → auto logout)
     - Multi-tab/device behavior (Full): sync state via storage event, force logout di tab lain
     - Audit log (Full): login/logout/role change events untuk forensik
     - Mock accounts: tabel role → email + password + permissions yang dipakai untuk demo
   - **User Journey & Flow** (sub-audit ke-7 — WAJIB di semua level):
     - Happy path: step-by-step prose 3-5 step di Fast, + Mermaid `sequenceDiagram` di Standard+
     - Entry point: dari mana user akses fitur ini (mis. menu sidebar, dashboard widget, deep link)
     - Exit point: ke mana user setelah fitur selesai (mis. redirect ke list, modal sukses, tetap di page)
     - Alternative flows (Standard+): minimum 2 (mis. validation error → tampilkan field error, network timeout → retry button)
     - Decision points (Standard+): mis. role-based redirect setelah login (admin → /admin, customer → /catalog)
     - Cross-feature dependency (Full): tabel "Fitur ini butuh / depend on" — mapping ke Module Map di CLAUDE.md (mis. Order butuh Auth + Cart sudah ready)
     - Full journey map (Full): Mermaid `flowchart` dengan branching + state khusus (loading, error, empty) + recovery flow
   - Edge Cases (1 di Minimal, 3 di Standard, 5+ di Full)
   - Consistency Notes (Full saja, kalau ada modul existing yang mirip)
   - Contract Test Cases (1 test per business rule + 1 test per session lifecycle event, vanilla untuk BE port)
   - Migrasi ke Production (instruksi: BE port test → run → update status Prototype → Production; **session storage**: ganti `localStorage` mock dengan httpOnly cookie + CSRF token di BE)

13e. **Simpan ringkasan untuk plan** (akan dipakai saat plan ditulis di Fase 5):
   - Siapkan content singkat untuk section "Business Rules & State" di plan (format lihat skill `sop-plan-prototype` section 13)
   - Content cuma summary + pointer ke `business-rules.md` — detail lengkap di file resmi, JANGAN duplicate
   - Saat Fase 5 langkah 19 (susun plan), section ini di-include sebagai section ke-13 di plan

13f. **Hand-off ke Fase 4**: rule express-able dari section "Domain Validation Rules" di `business-rules.md` → dipakai sebagai input desain Zod schema di Fase 4 langkah 15 (`.refine()` / `.superRefine()`). JANGAN duplicate rule di dua tempat — Zod schema HARUS reflect file `business-rules.md`, kalau berubah salah satu, sync manual via Fase 8 (test verifikasi).

13g. **Session contract artifacts** (output spec untuk BE implement):
   - **Zod `SessionSchema`** akan di-define di Fase 4 langkah 15 di file `src/schemas/session.ts`. Schema include: `SessionUserSchema` (id, email, name, role enum, permissions array), `SessionSchema` (user, token, refreshToken?, expiresAt, loginAt), `LoginInputSchema` (email, password), `LoginResponseSchema` (`{ data: { user, token, refreshToken, expiresAt } }`).
   - **Auth endpoints** akan masuk ke `openapi.yaml` (Fase 8 generate): `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `POST /api/v1/auth/refresh`, `GET /api/v1/auth/me` (current user). Plus OpenAPI `securitySchemes: bearerAuth` (JWT) yang BE implement.
   - **Mock fixtures multi-role** akan di-implement di Fase 6 di file `src/mocks/session.mock.ts`: minimum 1 entry per role yang ada di Permission Matrix. Helper `loginAs(role)` untuk demo quick switch tanpa retype kredensial.
   - **Session manager production-ready** (Fase 6): `src/api/session.ts` dengan function `login()`, `logout()`, `refresh()`, `getCurrentUser()`, `hasPermission(perm)`. Storage: `localStorage` key `__prototype_session` (di-isolate dari production storage). State management: Zustand/Pinia/Svelte store wrapper untuk reactivity di komponen (SPA) atau custom event `prototype:session-change` di `window` (HTML native).
   - **Saat BE siap**: ganti `localStorage` mock dengan httpOnly cookie (BE set + read) + CSRF token. Komponen yang baca `getCurrentUser()` TIDAK berubah — cuma internal storage strategy yang ganti.

## Fase 4 — Desain API Contract & URL Pattern (WAJIB)

14. **Desain URL pattern** untuk semua endpoint mock. **WAJIB ikuti convention**:

    ```
    GET    /api/v1/<resources>             → list (query: ?page=1&limit=20&q=keyword&sort=-createdAt)
    GET    /api/v1/<resources>/:id         → detail
    POST   /api/v1/<resources>             → create
    PATCH  /api/v1/<resources>/:id         → partial update
    PUT    /api/v1/<resources>/:id         → full replace (jarang dipakai)
    DELETE /api/v1/<resources>/:id         → delete
    POST   /api/v1/<resources>/:id/<action> → action endpoint (verb-as-sub-resource)
    GET    /api/v1/<resources>/:id/<sub>   → nested resource
    POST   /api/v1/auth/login              → auth
    POST   /api/v1/auth/refresh
    POST   /api/v1/auth/logout
    ```

    **Aturan**:
    - Prefix `/api/v1/` (versioning eksplisit)
    - Resource **plural** (`users` bukan `user`, `orders` bukan `order`)
    - Path **kebab-case** untuk multi-kata (`/user-profiles`, BUKAN `/userProfiles` atau `/user_profiles`)
    - HTTP verb sesuai semantik: GET (read), POST (create/action), PATCH (partial), PUT (full replace), DELETE
    - Action endpoint via sub-path (`/users/:id/verify`, BUKAN `/verifyUser`)
    - Filter/sort/paginate **via query string**, BUKAN path
    - JSON body **camelCase** (selaras dengan TypeScript convention FE)
    - Response shape standar: `{ data: T | T[], meta?: { page, totalPages, total } }` untuk list, `{ data: T }` untuk detail/create

15. **Desain Zod schema** untuk tiap resource. Schema ini = single source of truth untuk:
    - Runtime validation di form (FE)
    - TypeScript types (auto-inferred)
    - OpenAPI spec untuk BE (auto-generated via `zod-to-openapi`)
    - **Domain validation rules dari Fase 3.5** — rule express-able WAJIB masuk schema via `.refine()` / `.superRefine()`. JANGAN duplicate rule di form handler.

    Contoh struktur file `src/schemas/order.ts` (dengan business rules dari Fase 3.5):
    ```typescript
    import { z } from 'zod';

    export const OrderStatusEnum = z.enum(['draft', 'pending', 'approved', 'rejected']);

    export const OrderSchema = z.object({
      id: z.string().uuid(),
      customerId: z.string().uuid(),
      status: OrderStatusEnum,
      startDate: z.string().datetime(),
      endDate: z.string().datetime(),
      totalAmount: z.number().positive(),
      stockSnapshot: z.number().int().nonnegative(),
      createdAt: z.string().datetime(),
    });

    // Cross-field rules dari business-rules.md → .refine()
    export const CreateOrderSchema = OrderSchema
      .omit({ id: true, status: true, createdAt: true })
      .refine((data) => new Date(data.endDate) > new Date(data.startDate), {
        message: 'endDate harus setelah startDate',
        path: ['endDate'],
      })
      .refine((data) => data.totalAmount <= data.stockSnapshot, {
        message: 'totalAmount tidak boleh melebihi stock tersedia',
        path: ['totalAmount'],
      });

    export type Order = z.infer<typeof OrderSchema>;
    export type CreateOrderInput = z.infer<typeof CreateOrderSchema>;
    ```

    **Aturan**:
    - Setiap rule express-able dari `business-rules.md` WAJIB tercermin di Zod (`.refine()` / `.superRefine()` / enum / constraint).
    - Rule yang TIDAK express-able (state transition kompleks, permission matrix) tetap di `business-rules.md` saja — BE handle di service layer.
    - `path: ['fieldName']` di `.refine()` WAJIB diisi supaya error muncul di field yang benar (a11y `aria-describedby` bisa link).

    **Session schemas WAJIB** (Fase 3.5 sub-audit ke-6 output) di `src/schemas/session.ts`. **Role list di bawah adalah CONTOH** — sesuaikan dengan role yang ditentukan di Fase 3.5 langkah 13a (bisa ada `manager`, `auditor`, dll):
    ```typescript
    import { z } from 'zod';

    // Role enum WAJIB match tabel Roles di docs/shared/business-rules.md section "Session Management"
    export const RoleEnum = z.enum(['admin', 'staff', 'customer']);

    export const SessionUserSchema = z.object({
      id: z.string().uuid(),
      email: z.string().email(),
      name: z.string().min(1),
      role: RoleEnum,
      permissions: z.array(z.string()).default([]), // granular, mis. ['user.read', 'order.write']
    });

    export const SessionSchema = z.object({
      user: SessionUserSchema,
      token: z.string(),                // JWT access token
      refreshToken: z.string().optional(),
      expiresAt: z.string().datetime(),
      loginAt: z.string().datetime(),
    });

    export const LoginInputSchema = z.object({
      email: z.string().email(),
      password: z.string().min(8),
    });

    export const LoginResponseSchema = z.object({
      data: SessionSchema,
    });

    export type Role = z.infer<typeof RoleEnum>;
    export type SessionUser = z.infer<typeof SessionUserSchema>;
    export type Session = z.infer<typeof SessionSchema>;
    export type LoginInput = z.infer<typeof LoginInputSchema>;
    ```

    **Auth endpoints WAJIB** masuk URL pattern (langkah 14): `POST /api/v1/auth/login`, `POST /api/v1/auth/logout`, `POST /api/v1/auth/refresh`, `GET /api/v1/auth/me`. Plus OpenAPI security scheme `bearerAuth` (JWT) untuk semua endpoint yang butuh auth.

16. **Instalasi dependency** (kalau belum ada di project):
    - `zod` (runtime validation + types)
    - `@asteasolutions/zod-to-openapi` (auto-generate OpenAPI YAML dari Zod) — opsional tapi recommended
    - `dotenv` / `vite-env` untuk env flag (biasanya sudah ada)
    - **State management untuk session** (SPA only — pilih sesuai framework, cek dulu kalau sudah ada):
      - React → `zustand` (recommended — minimal API, support persist middleware)
      - Vue → `pinia` (recommended — official Vue store)
      - Svelte → built-in `writable` store dari `svelte/store` (no install) + `svelte-persisted-store` untuk persistence
      - Next.js → `zustand` sama seperti React
      - HTML native (Blade/Django/HTMX) → TIDAK perlu install — pakai `window.__session` + custom event `prototype:session-change` di vanilla JS
    - Konfirmasi ke user dulu sebelum install.

## Fase 5 — Plan & Persetujuan

17. **Load skill `sop-plan-prototype`** sebagai referensi format plan prototype.
    → Plan prototype BEDA dengan plan feature `/imp.dev` (no DB schema, no architecture per layer). Skill `sop-plan-prototype` punya section khusus prototype: Komponen Reuse/Baru, URL + API Contract, Zod Schemas, Animation Spec, OpenAPI Generation, dll.
    → **JANGAN** load `sop-plan` / `sop-plan-lengkap` — itu untuk feature development, beda konteks.

18. Tentukan **level plan** berdasarkan complexity path dari Fase 1 langkah 6:
    → **Fast path**: cukup ringkasan inline dengan minimum section (Reuse + Baru + URL/Contract + File Changes). Tidak perlu `EnterPlanMode` formal — tampilkan ringkasan langsung via `AskUserQuestion`.
    → **Standard path**: load skill `sop-plan-prototype` (base saja) → tulis plan dengan semua section base.
    → **Full path**: load skill `sop-plan-prototype` + `sop-plan-prototype-lengkap` → tulis plan dengan semua section + ASCII wireframe per halaman + Animation Spec detail per interaksi.

19. **Susun plan** mengikuti template di skill — jangan menyimpang dari struktur, jangan tambah section yang tidak relevan untuk prototype.

    **Section 13 (Business Rules & State)**: include ringkasan yang disiapkan di Fase 3.5 langkah 13e (state inventory + domain rules express-able + permission matrix + edge case count) + pointer ke `docs/shared/business-rules.md` untuk detail. JANGAN duplicate isi `business-rules.md` di plan — section 13 cuma summary 5-10 baris.

    **Section 14 (Session Management)**: include ringkasan dari Fase 3.5 sub-audit ke-6 (langkah 13g) — role list, token strategy (mis. JWT 1h + refresh 7d), idle timeout, multi-tab behavior, tabel mock accounts per role (email + password + permissions). Pointer ke `business-rules.md` section "Session Management" untuk detail lengkap. JANGAN duplicate.

    **Section 15 (User Journey & Flow)**: include ringkasan dari Fase 3.5 sub-audit ke-7 — happy path step ringkas (3-5 step), entry point + exit point, count alternative flow + decision point, cross-feature dependency (Full path). Untuk Standard+: include Mermaid sequence diagram inline kalau short, atau pointer ke `business-rules.md` section "User Journey" untuk diagram lengkap. JANGAN duplicate diagram di 2 tempat.

20. `AskUserQuestion` → **WAJIB approve sebelum lanjut**. Revisi sampai user puas.

## Fase 6 — Implementasi via Agent Terpilih (Production-Ready)

> **Delegasi ke agent** yang dipilih di Fase 1 langkah 5:
> - **SPA stack** → spawn `frontend-prototype-engineer` agent
> - **HTML native stack** → spawn `html-prototype-engineer` agent
>
> Agent akan implement API client layer, mock layer, schemas, dan UI sesuai stack masing-masing. Kalau **Fast path** (≤2 file) BOLEH skip agent spawn — implement inline mengikuti aturan agent yang relevan.

21. **Bikin struktur folder production-ready** (agent akan handle ini — referensi untuk SPA stack):

    ```
    src/
      api/
        client.ts              ← axios/ky instance + base URL + interceptor
        user.ts                ← getUserList(), getUser(id), createUser(), dll
        order.ts
      mocks/
        user.mock.ts           ← mock data + setTimeout
        order.mock.ts
      schemas/
        user.ts                ← Zod schemas (source of truth)
        order.ts
    ```

22. **Kontrak implementasi 3 file inti** (agent yang generate detail code — code example lengkap di file agent masing-masing):

    **`src/api/client.ts`** — central HTTP client + toggle. Spec yang harus dipenuhi agent:
    - Export `USE_MOCK: boolean` yang dibaca dari env var sesuai stack (lihat tabel di header)
    - Export `api` (axios instance) dengan `baseURL` dari env var dan `headers: { 'Content-Type': 'application/json' }`
    - **TIDAK** boleh hardcode `VITE_*` kalau stack-nya Next.js / SvelteKit

    **`src/api/<resource>.ts`** — function wrapper per resource. Spec:
    - Import `api`, `USE_MOCK` dari `./client` + Zod schemas dari `@/schemas/<resource>` + namespace mock dari `@/mocks/<resource>.mock`
    - Setiap function: `if (USE_MOCK) return mock.<fn>(...)`, lalu fallback `api.get/post/patch/delete`
    - **Write path**: validate input dengan `<Schema>.parse(input)` SEBELUM call (runtime validation)
    - **Read path**: validate response dengan `<Schema>.parse(data.data)` setelah unwrap
    - Komponen WAJIB import dari sini, **TIDAK PERNAH** dari `@/mocks/` langsung

    **`src/mocks/<resource>.mock.ts`** — mock implementation. Spec:
    - In-memory array fixture realistic (lihat skill `sop-plan-prototype-lengkap` section "Mock Data Strategy")
    - Helper: `delay(ms)`, `maybeError(rate = 0.05)`
    - Setiap function: log `console.info('[MOCK] <fn>', payload)` di awal, lalu `await delay(<sesuai estimasi Fase 3>)`, lalu `maybeError()`, lalu enforce business rules dari `business-rules.md` (state, permission, edge case), lalu return data
    - **JANGAN** cuma happy path — mock = behavioral spec untuk BE

    Code example lengkap per stack ada di:
    - **SPA**: agent `frontend-prototype-engineer` (load saat spawn)
    - **HTML native**: agent `html-prototype-engineer` (load saat spawn — pakai `window.USE_MOCK` + meta tag, file path `public/js/api/` + `public/js/mocks/` + `public/js/schemas/`)

23. **Untuk project fullstack server-rendered** (Laravel Blade, Django template, HTMX) — agent `html-prototype-engineer` handle ini:
    - **JS native intercept fetch/axios** di client (TIDAK bikin route/view BE baru).
    - HTMX: intercept `htmx:beforeRequest` untuk URL `/api/v1/*`, cancel + return mock HTML/JSON dengan delay.
    - Zod schema di-bundle ke browser via `<script type="module">` atau build tool → bridge ke HTML5 validation attribute (`required`, `pattern`, `minlength`).

24. **`.env.example`** + **`.env.local`** (kalau belum ada) — **prefix env var sesuai stack** (lihat tabel di header):
    ```
    # === React+Vite / Vue+Vite / Tauri ===
    VITE_USE_MOCK=true
    VITE_API_BASE_URL=/api/v1

    # === Next.js (ganti dari VITE_ ke NEXT_PUBLIC_) ===
    # NEXT_PUBLIC_USE_MOCK=true
    # NEXT_PUBLIC_API_BASE_URL=/api/v1

    # === SvelteKit (ganti ke PUBLIC_) ===
    # PUBLIC_USE_MOCK=true
    # PUBLIC_API_BASE_URL=/api/v1
    ```
    **Untuk HTML native** (Blade/Django/HTMX): TIDAK pakai `.env.example` — toggle via meta tag di layout:
    ```html
    <meta name="use-mock" content="true">
    <meta name="api-base-url" content="/api/v1">
    ```
    Script awal layout baca meta lalu set `window.USE_MOCK` dan `window.API_BASE_URL`.

    Saat BE siap → ganti env value (`*USE_MOCK=false` atau `content="false"`), set base URL ke endpoint asli. **Tidak ada code change di komponen**.

## Fase 7 — Implementasi UI (Reusable First)

> **Catatan**: detail per-stack ada di agent terpilih (`frontend-prototype-engineer` untuk SPA, `html-prototype-engineer` untuk HTML native). Langkah di bawah adalah **rules universal** yang berlaku untuk kedua agent.

25. Load skill umum: `coding-standards`, `html-standards`. Skill stack-specific (`react-patterns`/`nextjs-patterns`/`htmx-patterns`/dll) dan UI library skill (`daisyui-patterns`/`tailwindcss-patterns`) di-load oleh agent.

26. **Aturan implementasi file** (WAJIB ikut):
    - **File existing (UPDATE)** — mis. `App.tsx`, `router.tsx`, `routes/web.php`, `urls.py`, layout untuk inject banner, `package.json`, `.env.example` yang sudah ada: WAJIB `Read` dulu, lalu `Edit` (patch targeted). **JANGAN** `Write` (replace seluruh file). **JANGAN** hapus fungsi/route/import existing kecuali eksplisit di plan.
    - **File baru (NEW)** — mis. `src/api/client.ts`, `src/api/<resource>.ts`, `src/mocks/<resource>.mock.ts`, `src/schemas/<resource>.ts`, page/component baru: boleh `Write`.
    - Ikuti konvensi di CLAUDE.md (naming, struktur, package manager).
    - Ikuti plan yang sudah disetujui — jangan menyimpang.

27. **Implementasi page/feature** ikuti referensi dari Fase 2:
    - **Reuse komponen** dari listing Plan section "Komponen REUSE" — JANGAN bikin tandingan.
    - Komponen baru (Plan section "Komponen BARU") ditempatkan di folder shared components (BUKAN inline). Naming + props convention konsisten dengan komponen existing.
    - **SPA stack**: form pakai React Hook Form + `zodResolver(Schema)` — schema sama dengan API contract (DRY). Komponen call API via `@/api/<resource>`.
    - **HTML native stack**: form pakai HTML5 native validation attribute (di-bridge dari Zod schema) + Zod `safeParse()` di submit handler. Action via fetch (yang otomatis ter-intercept) atau HTMX `hx-post` (intercept global). API call lewat `public/js/api/<resource>.js` wrapper.

28. **Validasi client-side** (WAJIB — berlaku untuk kedua stack):
    - Zod schema = source of truth (single).
    - Error inline di bawah field, BUKAN alert.
    - A11y: `aria-invalid="true"`, `aria-describedby="<field>-error"`, `role="alert"` pada error.
    - On-blur + on-submit.

29. **Animasi** (WAJIB minimum):
    - Entry: fade-in/slide-in
    - Loading: spinner di button + disable + `aria-busy="true"` + skeleton di data area
    - Success: toast 2-3s dengan checkmark
    - Error: toast + field highlight + subtle shake 200ms
    - Transition: hover/focus pakai `transition-colors duration-200`

30. **UX clarity checklist** (wajib semua):
    - [ ] Submit button disable + spinner saat pending — no double submit
    - [ ] Empty state jelas (icon + text + CTA) saat list kosong
    - [ ] Loading skeleton ≥300ms, BUKAN halaman blank
    - [ ] Error state + tombol retry
    - [ ] Breadcrumb / back button
    - [ ] Label form ≠ placeholder (placeholder = hint contoh)
    - [ ] Konfirmasi destructive action via modal
    - [ ] Banner visible di top page: `🧪 PROTOTYPE — Mock active` (text fixed — JANGAN tambahkan env var di banner)

## Fase 8 — Quality Check, Generate OpenAPI & Verifikasi

31. **Quality check berdasarkan complexity path** (dari Fase 1 langkah 6):
    → **Fast path**: self-review checklist ringkas:
      - Reusability: komponen baru benar-benar dipakai pola reuse (cek listing Plan section Reuse & Baru)?
      - Contract: Zod schema = source of truth → API client + form pakai schema yang sama (DRY)?
      - Banner "🧪 PROTOTYPE" visible di page?
      - A11y: `aria-invalid`, `aria-describedby`, `aria-busy` ada di form?
      - Komponen call dari `@/api/<resource>` (SPA) atau `public/js/api/` (HTML native), BUKAN `@/mocks/` langsung?
    → **Standard path**: spawn agent `code-reviewer` dengan fokus:
      - Reusability & komponen baru di folder shared components
      - A11y compliance
      - Zod contract correctness (schema = API client = form)
      - Toggle `USE_MOCK` tidak bocor ke komponen
    → **Full path**: spawn `code-reviewer` DAN agent prototype terpilih (`frontend-prototype-engineer` atau `html-prototype-engineer`) secara **paralel** untuk re-review:
      - `code-reviewer`: contract correctness + a11y + preservation file existing
      - Agent prototype: reusability + animation pattern + UX clarity + komponen baru benar-benar reusable (justifikasi 3 use-case di plan)
      - Gabungkan findings, fix CRITICAL dulu
      - Re-review sekali jika ada fix CRITICAL (maks 1 iterasi)

32. **Generate OpenAPI YAML dari Zod schemas** (auto, single source of truth):

    Bikin script `scripts/generate-openapi.ts`:
    ```typescript
    import { OpenAPIRegistry, OpenApiGeneratorV3 } from '@asteasolutions/zod-to-openapi';
    import { UserSchema, CreateUserSchema } from '@/schemas/user';
    // ... register schemas + paths
    // output: docs/shared/openapi.yaml
    ```

    Jalankan: `npx tsx scripts/generate-openapi.ts` → output `docs/shared/openapi.yaml`.

33. **Jalankan test suite, lint, dan type check**:
    - Test suite existing harus tetap **PASS** (prototype TIDAK boleh break test existing):
      - Frontend: `pnpm test` / `pnpm vitest run`
      - Laravel: `php artisan test`
      - Django: `uv run pytest`
    - Lint:
      - TS/JS: `pnpm lint`
      - PHP: `./vendor/bin/pint --test`
      - Python: `uv run ruff check .`
    - Type check:
      - TS: `pnpm type-check` (atau `tsc --noEmit`)
      - Python (kalau ada mypy): `uv run mypy .`
    - Build (untuk SPA/Next.js): `pnpm build` — pastikan tidak ada error build
    → Perbaiki semua error sebelum lanjut. **JANGAN** suppress error dengan `@ts-ignore` / `eslint-disable` di prototype code yang akan jadi production code.

34. **Pastikan kode LENGKAP** — DILARANG ada di codebase:
    - `TODO`, `FIXME`, `XXX`, `HACK` tanpa context jelas (kalau perlu placeholder, pakai mock yang complete)
    - Placeholder `pass` / `return null` / `throw new Error('not implemented')` di handler
    - Console.log debug (selain `[MOCK]` logger di mock file — itu memang sengaja)
    - Komentar `// remove later` tanpa task list eksplisit

35. **Verifikasi render chain** kalau touch route (load skill `render-chain-verification`).

36. **Jalankan dev server** + instruksi user verifikasi di browser:
    - [ ] Golden path (input valid → success)
    - [ ] Validation error (input invalid → inline error)
    - [ ] Loading state (klik submit → spinner + disable)
    - [ ] Animasi smooth
    - [ ] Error mock (refresh sampai 500 muncul → error state)
    - [ ] Console log `[MOCK]` muncul (tanda mock aktif)
    - [ ] Banner "🧪 PROTOTYPE" visible

37. Kalau ada yang missing → balik ke Fase 7, perbaiki. JANGAN commit sampai semua pass.

## Fase 9 — Update CLAUDE.md, Commit, & Devlog dengan Integration Guide

38. **Auto-update CLAUDE.md** (incremental — JANGAN full regenerate, gunakan `Edit`).

    Prototype sering nambah folder/komponen/dependency baru yang harus ter-track supaya prototype/fitur berikutnya tahu pattern existing. WAJIB cek:

    → **Cek mode Module Map dulu**: kalau di CLAUDE.md Module Map pakai `@docs/claude/modules/<nama>.md` references = **Mode Split** → edit file detail per-modul. Kalau listing inline = **Mode Inline** → edit langsung di CLAUDE.md.

    → Update section **Shared UI Components** kalau:
      - Komponen baru ditambahkan di `src/components/ui/` (Plan section B) → WAJIB di-listing supaya komponen ini ter-discover untuk fitur berikutnya
    → Update section **Module Map** kalau:
      - Halaman baru di-mount di route → tambahkan ke listing modul terkait
      - Modul baru dibuat → tambah entry modul dengan business flow placeholder (prototype)
    → Update section **Integration Points** kalau:
      - Prototype masuk ke navigasi (menu sidebar, dashboard link, breadcrumb)
    → Update section **API Patterns** kalau:
      - Convention API contract baru ditetapkan di project ini (URL pattern, response shape, error format) — WAJIB di-dokumentasikan supaya BE & FE konsisten
    → Update section **Business Rules** (atau buat baru kalau belum ada) kalau:
      - File `docs/shared/business-rules.md` di-generate dari Fase 3.5 — tambahkan entry pointer ke file ini supaya CLAUDE.md tahu ada rules contract terpisah yang harus di-check saat refactor/bug fix di area ini
    → Update section **Tech Stack / Core Libraries** kalau:
      - Dependency baru di-install (`zod`, `@asteasolutions/zod-to-openapi`, `axios`, dll) → tambahkan ke daftar dependency dengan tujuan-nya
    → Update section **Struktur Direktori** kalau:
      - Folder baru dibuat: `src/api/`, `src/schemas/`, `src/mocks/`, `scripts/generate-openapi.ts` → dokumentasikan beserta peran-nya (mock layer akan dihapus saat integrasi BE — catat di sini)
    → Update section **Perintah Penting** kalau:
      - Script baru ditambahkan (mis. `npx tsx scripts/generate-openapi.ts`) → tambahkan ke perintah penting
    → Jika tidak ada perubahan di atas: skip step ini.

39. Commit dengan format conventional commits: `feat(prototype): <fitur> — UI + Zod contract + mock layer`
    - Body commit: list file API client, mock, schema, dan `docs/shared/openapi.yaml`.
    - **1 task = 1 commit** — jangan campur prototype berbeda.
    - **JANGAN tambahkan `Co-Authored-By`** di commit message.

40. **Wajib devlog** — load skill `sop-devlog`, tambah section khusus:

    ```markdown
    ## Integrasi ke Backend Asli (Production Migration)

    Prototype ini **production-ready**: integrasi BE tanpa refactor komponen.

    ### Langkah migrasi:
    1. BE implement endpoint sesuai `docs/shared/openapi.yaml` (auto-generated dari Zod) **DAN enforce business rules** di `docs/shared/business-rules.md` (state transitions, permission matrix, edge case handling).
    2. BE port test cases dari `business-rules.md` section "Contract Test Cases" → run terhadap endpoint asli. **Semua test WAJIB PASS** sebelum FE switch.
    3. FE: ubah env value sesuai stack (`VITE_USE_MOCK=false` untuk Vite, `NEXT_PUBLIC_USE_MOCK=false` untuk Next.js, `PUBLIC_USE_MOCK=false` untuk SvelteKit, atau `<meta name="use-mock" content="false">` untuk HTML native) + set base URL ke `<URL-BE-asli>`.
    4. Test: `pnpm dev` → cek console TIDAK ada log `[MOCK]` → request asli masuk ke BE. Re-run contract test → semua PASS.
    5. Update `business-rules.md`: ubah `Status: Prototype` → `Status: Production (verified <date> di MR #<id>)`.
    6. Cleanup (setelah integrasi stabil):
       - Hapus folder `src/mocks/`
       - Hapus toggle `USE_MOCK` di `src/api/client.ts` + `src/api/*.ts`
       - Hapus script `scripts/generate-openapi.ts` (kalau BE jadi source of truth)
       - Hapus banner "🧪 PROTOTYPE" dari layout
       - **JANGAN** hapus `business-rules.md` — file ini tetap jadi reference resmi.

    ### API Contract
    - File: `docs/shared/openapi.yaml`
    - Generated dari: `src/schemas/*.ts` (Zod schemas)
    - Re-generate: `npx tsx scripts/generate-openapi.ts`

    ### Endpoint yang harus di-implement BE
    | Method | URL                       | Request schema      | Response schema    | Latency target |
    |--------|---------------------------|---------------------|--------------------|----------------|
    | GET    | /api/v1/users             | -                   | { data: User[] }   | <500ms         |
    | POST   | /api/v1/users             | CreateUserInput     | { data: User }     | <800ms         |
    | PATCH  | /api/v1/users/:id         | UpdateUserInput     | { data: User }     | <800ms         |
    | DELETE | /api/v1/users/:id         | -                   | { data: { id } }   | <500ms         |

    ### Komponen Reusable yang Ditambahkan
    | Komponen          | Path                                  | Reusable di                          |
    |-------------------|---------------------------------------|--------------------------------------|
    | DateRangePicker   | src/components/ui/DateRangePicker.tsx | Report, Booking, Promo               |
    ```

41. Sampaikan ringkasan singkat ke user:
    - Apa yang diimplementasi (page + komponen reuse + komponen baru)
    - File yang diubah/ditambahkan (API client, schema, mock, OpenAPI YAML)
    - Link ke devlog + `docs/shared/openapi.yaml`
    - **Next step**: kasih `docs/shared/openapi.yaml` + `docs/shared/business-rules.md` ke BE dev → BE implement endpoint + enforce business rules + port contract tests → FE switch toggle env (`*USE_MOCK=false`). Tidak ada refactor komponen.
    - Hal yang perlu review manual oleh tim (kalau ada — mis. animation timing, copywriting).
