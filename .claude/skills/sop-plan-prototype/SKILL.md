---
name: sop-plan-prototype
description: Load skill ini saat membuat implementation plan UNTUK PROTOTYPE (command `/imp.prototype`). Berisi aturan plan prototype, level plan (Fast/Standard/Full), dan template section inti khusus prototype (Komponen Reuse/Baru, API Contract, Zod Schemas, File Changes). Untuk template lengkap semua section + wireframe + contoh prototype, load juga skill `sop-plan-prototype-lengkap`. JANGAN pakai skill ini untuk feature development biasa — pakai `sop-plan` + `sop-plan-lengkap`.
---

# SOP Implementation Plan — Prototype

**Department:** Engineering | **Version:** 01 | **Scope:** Command `/imp.prototype` only

---

## Overview

**Prototype Implementation Plan** adalah dokumen perencanaan UI prototype client-side yang **production-ready**: prototype yang dibuat dengan plan ini bisa langsung diintegrasi ke backend asli via env flag toggle, BUKAN refactor komponen.

**Filosofi**: prototype bukan throwaway UI — prototype = **spec** + **proof-of-concept UI** + **reusable components yang nambah pool project**. Plan harus memastikan ketiga output ini ter-design eksplisit dari awal.

**Skill ini KHUSUS untuk command `/imp.prototype`** — JANGAN dipakai untuk feature development biasa (`/imp.dev`). Skill ini tidak punya section DB Schema, Architecture per Layer, atau Migration karena prototype tidak menyentuh backend. Untuk feature dev, pakai skill `sop-plan` + `sop-plan-lengkap`.

---

## Level Plan

Tidak semua prototype butuh plan lengkap. Pilih level sesuai kompleksitas:

| Level | Kapan Digunakan | Section yang Ditulis |
|-------|----------------|---------------------|
| **Fast** | 1 halaman, 1 resource, ≤1 form, no state management baru | Ringkasan inline (tanpa format plan formal) — cukup tampilkan listing Reuse/Baru + API Contract + persetujuan via `AskUserQuestion` |
| **Standard** | 2-4 halaman, 1-2 resource, multi-form, no complex state | Semua section WAJIB (no Layout Wireframe formal — cukup deskripsi) |
| **Full** | 5+ halaman, multi-resource, butuh state management baru (Zustand/Redux/Pinia), complex routing/flow | Semua section WAJIB + Layout Wireframe ASCII per halaman + Animation Detail per interaksi |

**Panduan memilih level:**
- Prototype **1 form login** → Fast
- Prototype **CRUD 1 resource** (list + detail + form create/edit) → Standard
- Prototype **dashboard multi-widget + 3 form + filter kompleks** → Full
- Prototype **mobile-first multi-step wizard 5 step** → Full

---

## Aturan Penting

1. **WAJIB audit komponen existing** sebelum menulis plan — Reuse > Baru. Komponen baru harus punya justifikasi 3 use-case nyata.
2. **WAJIB audit pola UI existing** — referensi 1-2 halaman mirip dari project untuk layout/spacing/animasi. DILARANG invent style baru.
3. **Zod schema = single source of truth** — DILARANG define duplikat TypeScript interface atau form validation rule terpisah.
4. **URL pattern konsisten**: `/api/v1/<resource>` plural + kebab-case path + camelCase body + HTTP verb sesuai semantik.
5. **DILARANG sentuh BE asli** — no new route/view/controller di backend.
6. **DILARANG hardcode env value** — pakai env var per stack untuk toggle mock/real (`VITE_USE_MOCK` untuk Vite, `NEXT_PUBLIC_USE_MOCK` untuk Next.js, `PUBLIC_USE_MOCK` untuk SvelteKit, `window.USE_MOCK` via meta tag untuk HTML native).
7. **DILARANG berasumsi** — kalau ada ambiguity (state, validation rule, edge case business), tanyakan ke user lewat `AskUserQuestion` SEBELUM plan finalized.
8. **WAJIB cantumkan banner spec** — "🧪 PROTOTYPE — Mock active" harus visible di layout/page.

---

## Daftar Section

| # | Section | Penjelasan | Wajib |
|---|---------|-----------|-------|
| 1 | **Komponen REUSE (existing)** | Listing komponen dari `src/components/ui/` (atau equivalent) yang akan dipakai + variant | **Ya (selalu)** |
| 2 | **Komponen BARU + Justifikasi 3 Use-Case** | Listing komponen baru di `src/components/ui/` + 3 use-case reusable nyata. Tanpa 3 use-case → inline saja. | **Ya (kalau ada komponen baru)** |
| 3 | **URL & API Contract** | Tabel: method, URL, request schema, response schema, latency mock, error scenarios | **Ya (selalu)** |
| 4 | **Zod Schemas** | Listing schema yang akan di-define di `src/schemas/<resource>.ts` + relasi (extend/omit/partial) | **Ya (selalu)** |
| 5 | **Layout Tampilan** | ASCII wireframe per halaman (Full path) atau deskripsi layout (Standard path). Komponen baru ditandai `(NEW)` | **Ya untuk Full, opsional Standard** |
| 6 | **Animation & UX Spec** | Entry animation, loading state, success/error feedback per interaksi. Plus UX checklist (empty state, disable submit, banner, dll) | **Ya (selalu)** |
| 7 | **File Changes** | Tree view file dengan marker NEW / UPDATE. Pisah API client / mocks / schemas / pages / components | **Ya (selalu)** |
| 8 | **Mock Data Strategy** | Fixture data realistic (bukan `name: "test"`) + error injection rate + edge case data | Jika ada list/table |
| 9 | **Install Command** | Package baru: `zod`, `@asteasolutions/zod-to-openapi`, `axios`, dll | Jika ada install |
| 10 | **Environment Variables** | `.env.example` entries (prefix sesuai stack: `VITE_*` / `NEXT_PUBLIC_*` / `PUBLIC_*`) atau meta tag untuk HTML native | **Ya (selalu)** |
| 11 | **OpenAPI Generation** | Script path + endpoint listing yang akan ter-generate | **Ya (selalu)** |
| 12 | **Research Findings** | Library research (kalau Full path butuh lib baru — DateRangePicker, Chart, dll), license check | Jika ada research |
| 13 | **Business Rules & State** | Ringkasan business rules dari Fase 3.5 audit + pointer ke `docs/shared/business-rules.md`. Rule express-able tercermin di Zod schema (section 4). | **Ya (selalu)** |
| 14 | **Session Management** | Ringkasan dari Fase 3.5 sub-audit ke-6: role list + token strategy + idle timeout + multi-tab behavior + tabel mock accounts per role. Pointer ke section "Session Management" di `business-rules.md`. Zod `SessionSchema` di-define di section 4. | **Ya (selalu)** |
| 15 | **User Journey & Flow** | Ringkasan dari Fase 3.5 sub-audit ke-7: happy path step (3-5 baris) + entry/exit point + count alternative flow + decision point + cross-feature dependency (Full). Diagram Mermaid sequence/flowchart di skill lengkap atau pointer ke `business-rules.md`. | **Ya (selalu)** |
| 16 | **Page Status Config** | Tabel pathname → status development (`progress` / `ready` / `done`). Acuan untuk file `src/config/page-status.ts` + `PrototypeBanner`. Tim dev tau mana halaman ready di-handover BE. | **Ya (selalu)** |

---

## Template Section Inti (Base)

### Section 1: Komponen REUSE (existing)

```markdown
## Komponen REUSE (existing)

| Komponen     | Path                                | Variant yang dipakai      | Sumber              |
|--------------|-------------------------------------|---------------------------|---------------------|
| Button       | src/components/ui/Button.tsx        | primary, ghost            | Shared UI Component |
| InputField   | src/components/ui/Input.tsx         | text, email, with-label   | Shared UI Component |
| Modal        | src/components/ui/Modal.tsx         | default size              | Shared UI Component |
| Toast        | src/components/ui/Toast.tsx         | success, error            | Shared UI Component |
```

### Section 2: Komponen BARU + Justifikasi 3 Use-Case

```markdown
## Komponen BARU

| Komponen        | Path                                       | Justifikasi 3 Use-Case Reusable                                                |
|-----------------|--------------------------------------------|---------------------------------------------------------------------------------|
| DateRangePicker | src/components/ui/DateRangePicker.tsx      | (1) Report filter (2) Booking range (3) Promo period                            |
| EmptyState      | src/components/ui/EmptyState.tsx           | (1) List kosong (2) Search no result (3) Error fallback                         |

> **Jika tidak ketemu 3 use-case nyata** → komponen JANGAN dibuat, inline saja di page.
```

### Section 3: URL & API Contract

```markdown
## URL & API Contract

| Method | URL                              | Request schema     | Response schema    | Latency mock | Error scenarios            |
|--------|----------------------------------|--------------------|--------------------|--------------|----------------------------|
| GET    | /api/v1/users                    | -                  | UserListResponse   | 300ms        | 401, 500 (5%)              |
| GET    | /api/v1/users/:id                | -                  | UserResponse       | 200ms        | 401, 404, 500 (5%)         |
| POST   | /api/v1/users                    | CreateUserSchema   | UserResponse       | 700ms        | 400 (validation), 401, 500 |
| PATCH  | /api/v1/users/:id                | UpdateUserSchema   | UserResponse       | 600ms        | 400, 401, 404, 500         |
| DELETE | /api/v1/users/:id                | -                  | DeleteResponse     | 400ms        | 401, 404, 500              |

**Aturan URL:**
- Prefix `/api/v1/`, resource plural, kebab-case
- HTTP verb sesuai semantik
- JSON body camelCase
- Response shape: `{ data: T | T[], meta?: { page, totalPages, total } }`
```

### Section 4: Zod Schemas

```markdown
## Zod Schemas

File `src/schemas/user.ts`:

| Schema              | Definisi                                                       | Dipakai untuk                    |
|---------------------|----------------------------------------------------------------|----------------------------------|
| `UserSchema`        | Base shape (id, name, email, role, createdAt)                  | API response validation, types   |
| `CreateUserSchema`  | `UserSchema.omit({ id: true, createdAt: true })`               | Form create, POST body           |
| `UpdateUserSchema`  | `CreateUserSchema.partial()`                                    | Form edit, PATCH body            |
| `UserListResponse`  | `z.object({ data: z.array(UserSchema), meta: PaginationMeta })`| GET list response                |

**Type inferred:** `User`, `CreateUserInput`, `UpdateUserInput`, `UserListResponse`
```

### Section 7: File Changes

````markdown
## File Changes

```
src/
  api/
    client.ts                            [NEW]   ← HTTP client + USE_MOCK toggle
    user.ts                              [NEW]   ← API functions (toggle mock/real)
  mocks/
    user.mock.ts                         [NEW]   ← Mock data + setTimeout
  schemas/
    user.ts                              [NEW]   ← Zod schemas + types
  pages/
    UserList.tsx                         [NEW]   ← List page
    UserForm.tsx                         [NEW]   ← Create/edit form
  components/
    ui/
      DateRangePicker.tsx                [NEW]   ← Komponen baru (reusable, 3 use-case)
      EmptyState.tsx                     [NEW]   ← Komponen baru
  App.tsx                                [UPDATE] ← Tambah route /users
scripts/
  generate-openapi.ts                    [NEW]   ← Script generate docs/shared/openapi.yaml
docs/
  shared/
    openapi.yaml                         [GENERATED] ← Output script
.env.example                             [UPDATE] ← Tambah env var sesuai stack (VITE_* / NEXT_PUBLIC_* / PUBLIC_*)
.env.local                               [NEW]   ← User-specific (gitignored)
package.json                             [UPDATE] ← Tambah zod, @asteasolutions/zod-to-openapi
```
````

### Section 10: Environment Variables

````markdown
## Environment Variables

**Prefix sesuai stack project** (lihat tabel env var per stack di header command `/imp.prototype`):

`.env.example` (contoh untuk Vite — ganti prefix kalau stack lain):

```
VITE_USE_MOCK=true
VITE_API_BASE_URL=/api/v1

# Next.js: NEXT_PUBLIC_USE_MOCK=true, NEXT_PUBLIC_API_BASE_URL=/api/v1
# SvelteKit: PUBLIC_USE_MOCK=true, PUBLIC_API_BASE_URL=/api/v1
```

`.env.local` (gitignored, user-specific): sama format dengan `.env.example`.

**HTML native** (Blade/Django/HTMX): TIDAK pakai `.env.example`. Toggle via meta tag di layout: `<meta name="use-mock" content="true">`.

**Saat integrasi BE asli:** ubah env value (`*USE_MOCK=false` atau meta `content="false"`) + set base URL ke endpoint asli. **Tidak ada code change di komponen**.
````

### Section 11: OpenAPI Generation

```markdown
## OpenAPI Generation

**Script**: `scripts/generate-openapi.ts`
**Input**: Zod schemas di `src/schemas/*.ts`
**Output**: `docs/shared/openapi.yaml`

**Endpoints yang akan ter-generate:**
- GET /api/v1/users
- GET /api/v1/users/:id
- POST /api/v1/users
- PATCH /api/v1/users/:id
- DELETE /api/v1/users/:id

**Cara jalankan**: `npx tsx scripts/generate-openapi.ts`

**Output untuk BE**: file `docs/shared/openapi.yaml` jadi spec resmi yang BE implement.
```

### Section 13: Business Rules & State Audit

> **Filosofi**: prototype = source of truth untuk BE. Bug business rule di prototype = bug di production. Audit ini menghasilkan `docs/shared/business-rules.md` yang BE WAJIB enforce.

```markdown
## Business Rules & State

**File contract**: `docs/shared/business-rules.md` (generated dari Fase 3.5 audit)

### Ringkasan State (Standard+)
| State    | Initial? | Terminal? | Deskripsi singkat       |
|----------|----------|-----------|-------------------------|
| draft    | ✓        |           | Order baru dibuat       |
| pending  |          |           | Menunggu approval       |
| approved |          | ✓         | Disetujui manager       |
| rejected |          | ✓         | Ditolak manager         |

### Domain Rules yang Masuk Zod Schema (express-able)
| Rule                                  | Lokasi di Zod                       |
|---------------------------------------|-------------------------------------|
| endDate > startDate                   | `CreateOrderSchema.refine()`        |
| totalAmount ≤ stockSnapshot           | `CreateOrderSchema.refine()`        |
| approvalNote required jika role=admin | `CreateOrderSchema.refine()`        |

### Rules yang Prose-Only (di business-rules.md)
- State transitions valid + DILARANG (kompleks, BE service layer)
- Permission matrix (role × action × ownership)
- Edge case business (X scenarios) + expected behavior
- Consistency notes dengan modul existing

### Contract Test Cases
Lihat `docs/shared/business-rules.md` section "Contract Test Cases" — N test stubs portable yang BE WAJIB port + run terhadap endpoint asli sebelum FE switch `*USE_MOCK=false` (prefix per stack).
```

**Aturan penting saat menulis section 13:**

1. **Pisahkan rule express-able vs prose-only secara eksplisit** di plan — supaya developer tahu mana yang di-handle Zod, mana yang di service layer BE.
2. **Pointer ke `business-rules.md`** WAJIB ada — itu file resmi, plan section cuma summary.
3. **Cantumkan jumlah contract test cases** yang akan di-generate (untuk visibility ke user).
4. **JANGAN duplicate** business rules di section ini dan di `business-rules.md` — section ini ringkasan, file itu detail.

### Section 14: Session Management

```markdown
## Session Management

**File contract**: `docs/shared/business-rules.md` section "Session Management"
**Zod schemas**: `src/schemas/session.ts` (`RoleEnum`, `SessionUserSchema`, `SessionSchema`, `LoginInputSchema`)
**Session manager**: `src/api/session.ts` (`login`, `logout`, `refresh`, `getCurrentUser`, `hasPermission`, `isAuthenticated`)
**State store**: `src/stores/session.ts` (Zustand reactive bridge — React/Next, **TANPA persist middleware** karena storage di `api/session.ts`), Pinia (Vue), `writable` (Svelte), atau `window.session` + custom event (HTML native)

### Roles
| Role     | Deskripsi                              | Granular permissions (sample)          |
|----------|----------------------------------------|----------------------------------------|
| admin    | Full access                            | all (implicit)                         |
| staff    | Operational access                     | user.read, order.read, order.write     |
| customer | Self-service                           | order.read (own only)                  |

### Token Strategy
- Access token: JWT, expiry 1 jam, di-return di `LoginResponse.data.token`
- Refresh token: 7 hari, di-return di `LoginResponse.data.refreshToken`. Auto-refresh saat access token expire dalam 5 menit (interceptor di `api/client.ts`).
- Idle timeout: 15 menit no activity → auto logout (Standard+).

### Mock Accounts (WAJIB minimum 1 per role)
| Role     | Email                  | Password       |
|----------|------------------------|----------------|
| admin    | admin@imp.co.id        | prototype123   |
| staff    | staff@imp.co.id        | prototype123   |
| customer | customer@imp.co.id     | prototype123   |

Helper `loginAs(role)` tersedia saat `USE_MOCK=true` untuk demo quick-switch.

### Storage Strategy
- **Prototype**: `localStorage` key `__prototype_session` (Zod-validated)
- **Production**: httpOnly cookie + CSRF token (BE set, FE tidak akses langsung). Function signature `getCurrentUser()` / `hasPermission()` TIDAK berubah.
```

**Aturan penting saat menulis section 14:**

1. **Tabel roles + permissions WAJIB ada** — itu jadi acuan BE buat role + permission table di DB.
2. **Tabel mock accounts WAJIB ada** — minimum 1 entry per role. Itu jadi acuan BE buat seed data initial users.
3. **Migration to production** WAJIB di-mention — gimana ganti `localStorage` ke httpOnly cookie tanpa refactor komponen.
4. **JANGAN duplicate** dengan section 13 Permission Matrix — section 14 fokus session lifecycle + storage, section 13 fokus permission per action.

### Section 15: User Journey & Flow

````markdown
## User Journey & Flow

**File contract**: `docs/shared/business-rules.md` section "User Journey & Flow"

### Entry Point
- **Dari mana user akses fitur**: menu sidebar "Orders" / dashboard widget "Recent Orders" / deep link `/orders/:id`
- **Prerequisite**: user harus authenticated (lihat section 14 Session) + role minimal `customer`

### Happy Path
1. User klik menu "Orders" di sidebar
2. Sistem load list orders (GET `/api/v1/orders`) — render skeleton ≥300ms
3. User klik "Create Order" → modal create form muncul (fade-in 200ms)
4. User isi form (validation realtime via Zod)
5. User submit → POST `/api/v1/orders` → success toast → redirect ke `/orders/:newId`

### Alternative Flows (count: 2)
- **Validation error**: form punya field invalid → field highlight + inline error + tetap di form
- **Stock habis** (business rule): submit → 409 → modal "Stock changed" + offer refresh

### Decision Points (count: 1)
- Setelah login: role=admin → redirect `/admin/orders`, role=customer → redirect `/orders/my`

### Exit Point
- Setelah create success: redirect ke `/orders/:newId` (detail page)
- Setelah cancel: tetap di list `/orders`

### Cross-Feature Dependency (Full only)
| Fitur ini butuh    | Status di project   | Lokasi di Module Map        |
|--------------------|---------------------|------------------------------|
| Auth (login flow)  | Ready / In progress | `apps/auth/`                 |
| Product Catalog    | Ready               | `apps/catalog/`              |
| Cart               | NOT YET             | (perlu di-implement dulu)    |

### Mermaid Sequence Diagram (Standard+)
Detail diagram di `business-rules.md` section "User Journey" — jangan duplicate di plan section ini.
````

**Aturan penting saat menulis section 15:**

1. **Step happy path WAJIB** — minimum 3 step, maximum 7 step (kalau lebih, pecah jadi sub-flow).
2. **Entry + Exit point WAJIB** — tanpa ini, BE tidak tau gimana user masuk ke endpoint + ke mana setelahnya.
3. **Count alternative flow + decision point WAJIB** — tampilkan total angka, detail di `business-rules.md`.
4. **Cross-feature dependency WAJIB di Full path** — kalau fitur ini extend modul existing, list-kan supaya BE tidak break dependency.
5. **JANGAN duplicate Mermaid diagram** di plan section + file resmi — diagram cuma di `business-rules.md`, plan kasih pointer.

### Section 16: Page Status Config

````markdown
## Page Status Config

**File**: `src/config/page-status.ts` (SPA) atau `public/js/config/page-status.js` (HTML native)
**Komponen consumer**: `PrototypeBanner` (mount di root layout, conditional via `*USE_MOCK=true`)

### Mapping pathname → status

| Pathname pattern   | Status               | Warna   | Halaman / Fitur               |
|--------------------|----------------------|---------|-------------------------------|
| `/login`           | 🟢 done              | emerald | Login form (BE live)          |
| `/auth/*`          | 🟢 done              | emerald | Auth flow (BE live)           |
| `/dashboard`       | 🔵 ready             | blue    | Dashboard (UI final, spec stable) |
| `/orders`          | 🔵 ready             | blue    | Order list + form             |
| `/orders/:id`      | 🔵 ready             | blue    | Order detail                  |
| `/reports`         | 🟡 progress          | amber   | Reports (masih iterasi UI)    |
| `/settings`        | 🟡 progress          | amber   | Settings (draft)              |

### Aturan update status

- **progress → ready**: pindah saat UI final + `business-rules.md` section terkait stable + stakeholder approve. Tim BE bisa mulai implement dari status ini.
- **ready → done**: pindah saat BE implement live + contract test passing di production.
- **JANGAN auto-derive** dari git/test result — dev manual update saat status berubah.

### Cara ubah status (Recommended: command `/imp.prototype-status`)

Pakai command **`/imp.prototype-status`** untuk batch update status + audit otomatis ke devlog. Argumen: list pasangan URL + status baru.

Contoh batch update 3 halaman:

```
/imp.prototype-status /dashboard ready, /orders ready, /reports progress
```

Atau newline-separated:

```
/imp.prototype-status
/dashboard ready
/orders ready
/orders/:id ready
```

Atau tanpa argumen → tampilkan **report status saat ini** (read-only) + opsi untuk lanjut update.

Command jalanin:
1. Validate pair (URL pathname + status valid)
2. Tampilkan **pre-transition checklist** sesuai target status (panduan, bukan auto-enforce)
3. Konfirmasi via `AskUserQuestion` + minta approver email
4. Edit `src/config/page-status.ts` (atau equivalent HTML native) targeted
5. Append section "Status Transitions" di `docs/devlogs/<branch>.md` (timestamp + dev + approver + checklist verified)
6. Commit `chore(prototype): <ringkas perubahan>`

### Cara ubah status (Alternative: edit manual)

Kalau cuma 1 line edit cepat, dev boleh edit `src/config/page-status.ts` langsung — TAPI **WAJIB self-report** di devlog section "Status Transitions" supaya ke-audit. Tanpa devlog entry, history hilang dan tim lain tidak tahu kapan status berubah.

### Saat BE siap (semua halaman = `done`)
- Hapus `PrototypeBanner` dari root layout
- Hapus `src/config/page-status.ts`
- Hapus keyframes `prototype-countdown` + `fade-in` di global CSS
````

**Aturan penting saat menulis section 16:**

1. **Tabel WAJIB ada** — minimum 1 row per halaman utama di prototype.
2. **Status WAJIB pakai 3 nilai fixed**: `progress` / `ready` / `done` (jangan invent custom status).
3. **Sync dengan reality**: kalau halaman X di prototype masih draft, status WAJIB `progress` (jangan over-promise ke BE).
4. **Update history WAJIB di devlog** (section "Status Transitions") — setiap perubahan status (mis. dashboard `progress → ready`) di-catat dengan timestamp + dev + approver + checklist verified. Tanpa entry devlog, history hilang.
5. **Pakai command `/imp.prototype-status`** untuk ubah status (batch + auto-audit). Edit manual boleh untuk 1 line cepat, tapi tetap WAJIB self-report di devlog.

---

## Untuk template lengkap (Standard / Full path)

Untuk template **Layout Tampilan ASCII wireframe**, **Animation & UX Spec detail per interaksi**, dan **contoh prototype lengkap end-to-end** (form login, CRUD user, dashboard), load skill `sop-plan-prototype-lengkap`.
