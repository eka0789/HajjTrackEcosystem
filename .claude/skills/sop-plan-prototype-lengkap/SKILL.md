---
name: sop-plan-prototype-lengkap
description: Template lengkap dan contoh end-to-end untuk plan PROTOTYPE — ASCII wireframe per halaman, Animation & UX Spec detail per interaksi, plus contoh prototype lengkap (form login, CRUD user, dashboard). Load skill ini untuk level plan Standard/Full di `/imp.prototype`. Skill base `sop-plan-prototype` berisi aturan + section inti saja.
---

# SOP Implementation Plan Prototype — Template Lengkap

Skill ini melengkapi `sop-plan-prototype` dengan template detail untuk Standard/Full path.

---

## Section 5: Layout Tampilan (ASCII Wireframe)

WAJIB untuk Full path. Opsional untuk Standard path (cukup deskripsi inline).

### Aturan Wireframe

- Komponen baru ditandai `(NEW)` di samping nama elemen
- Komponen yang reuse dari existing ditandai `(REUSE: ComponentName)`
- Pisah desktop (≥1024px) dan mobile (<768px) — wireframe terpisah
- Cantumkan state khusus: empty state, loading state, error state — minimal 1 dari 3 di-wireframe
- Banner "🧪 PROTOTYPE" WAJIB visible di wireframe

### Format Wireframe

````markdown
## Layout Tampilan

### Halaman: User List (`/users`)

**Desktop (≥1024px):**

```
┌────────────────────────────────────────────────────────────────────┐
│ 🧪 PROTOTYPE — Mock active                                          │ ← Banner (REUSE: PrototypeBanner)
├────────────────────────────────────────────────────────────────────┤
│ [Sidebar (REUSE)]  │  Breadcrumb: Home › Users                     │
│                    │                                                │
│  • Dashboard       │  ┌────────────────────────────────┐ [+ Add]   │ ← Button (REUSE: primary)
│  • Users     ●     │  │ Search... 🔍 (REUSE: Input)    │            │
│  • Reports         │  └────────────────────────────────┘            │
│                    │                                                │
│                    │  Filter: [Role ▼] [Status ▼] [DateRange (NEW)]│ ← DateRangePicker (NEW)
│                    │                                                │
│                    │  ┌──────────────────────────────────────────┐ │
│                    │  │ Name        Email          Role    Actions │ ← Table (REUSE)
│                    │  ├──────────────────────────────────────────┤ │
│                    │  │ John Doe    john@x.com     Admin   ⋮      │ │
│                    │  │ Jane Smith  jane@x.com     Staff   ⋮      │ │
│                    │  │ ... (skeleton row saat loading)            │ │
│                    │  └──────────────────────────────────────────┘ │
│                    │                                                │
│                    │  ◄ 1 2 3 ... 10 ► (REUSE: Pagination)         │
└────────────────────────────────────────────────────────────────────┘
```

**Mobile (<768px):**

```
┌──────────────────────────────────┐
│ 🧪 PROTOTYPE — Mock active        │ ← Banner
├──────────────────────────────────┤
│ ☰ Users           [+ Add]         │ ← Header (REUSE) + Button
├──────────────────────────────────┤
│ [Search...      🔍]               │
│ [Filter ▼] [Sort ▼]               │
│                                   │
│ ┌──────────────────────────────┐ │
│ │ John Doe                      │ │ ← Card layout (REUSE: UserCard)
│ │ john@x.com • Admin            │ │
│ │                       [...] ⋮ │ │
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │ Jane Smith                    │ │
│ │ jane@x.com • Staff            │ │
│ │                       [...] ⋮ │ │
│ └──────────────────────────────┘ │
│                                   │
│           ◄ 1 2 3 ►              │
└──────────────────────────────────┘
```

**Empty state:**

```
┌──────────────────────────────────┐
│         📋 (icon)                 │
│                                   │
│      Belum ada user               │
│ Mulai dengan menambahkan user     │
│  pertama klik tombol di bawah     │
│                                   │
│       [+ Add User]                │ ← CTA (REUSE: Button primary)
└──────────────────────────────────┘
```

**Loading state:**

Skeleton row (REUSE: Skeleton component) — 5 baris dummy, animate-pulse.
````

---

## Section 6: Animation & UX Spec (Detail)

WAJIB untuk semua level. Detail level naik di Full path.

### Format Animation Spec

```markdown
## Animation & UX Spec

### Per Interaksi

| Interaksi              | Animation                                  | Duration | A11y                        |
|------------------------|--------------------------------------------|----------|------------------------------|
| Page load              | Fade-in container                          | 200ms    | `aria-busy` saat data fetch |
| Modal open             | Scale 0.95→1 + fade-in backdrop            | 150ms    | Focus trap, `aria-modal`    |
| Form submit (pending)  | Spinner di button + disable + grayscale    | -        | `aria-busy="true"`           |
| Form submit (success)  | Toast slide-in top-right + checkmark icon  | 200ms in, 2.5s visible, 200ms out | `role="status"` `aria-live="polite"` |
| Form submit (error)    | Toast slide-in + field shake 200ms         | 200ms    | `role="alert"` `aria-live="assertive"` |
| Field validation error | Border red transition + icon fade-in       | 150ms    | `aria-invalid="true"` `aria-describedby` |
| Table row hover        | Background transition                      | 100ms    | -                            |
| Delete confirmation    | Modal scale-in + backdrop blur             | 200ms    | Focus on Cancel by default  |
| List item add          | Slide-in from top + highlight bg 2s        | 300ms    | `aria-live="polite"` announce |
| List item remove       | Slide-out left + fade 200ms                | 200ms    | `aria-live="polite"` announce |

### UX Checklist (WAJIB SEMUA)

- [ ] Submit button disable + spinner saat pending — no double submit
- [ ] Empty state jelas (icon + text + CTA) saat list kosong
- [ ] Loading skeleton ≥300ms, BUKAN halaman blank
- [ ] Error state + tombol retry
- [ ] Breadcrumb / back button
- [ ] Label form ≠ placeholder (placeholder = hint contoh)
- [ ] Konfirmasi destructive action via modal
- [ ] Banner visible di top page: `🧪 PROTOTYPE — Mock active` (fixed text, tanpa env var)
- [ ] Tab order logical (keyboard navigation)
- [ ] Focus visible (focus ring style)
- [ ] Form error message announced (aria-live)
```

---

## Section 8: Mock Data Strategy

Untuk prototype dengan list/table, mock data WAJIB realistic — bukan `name: "test"`.

### Format

````markdown
## Mock Data Strategy

### Fixture

File `src/mocks/user.mock.ts`:

```typescript
const users: User[] = [
  { id: 'usr_1', name: 'Andi Wijaya', email: 'andi.wijaya@imp.co.id', role: 'admin', createdAt: '2026-05-12T08:30:00Z' },
  { id: 'usr_2', name: 'Sari Kusuma', email: 'sari.kusuma@imp.co.id', role: 'staff', createdAt: '2026-05-13T09:15:00Z' },
  { id: 'usr_3', name: 'Budi Santoso', email: 'budi.santoso@imp.co.id', role: 'staff', createdAt: '2026-05-14T10:20:00Z' },
  { id: 'usr_4', name: 'Maya Pratiwi', email: 'maya.pratiwi@imp.co.id', role: 'customer', createdAt: '2026-05-15T11:00:00Z' },
  // ... minimum 20 entries untuk demo pagination
];
```

### Edge Case Data

- 1 entry dengan name super panjang (test overflow)
- 1 entry dengan field optional kosong (test null handling)
- 1 entry dengan special char (test escape: `O'Brien`, `<script>`)
- Minimum 20 entries (test pagination ≥10/page)

### Error Injection

- Random 5% per call → throw `Error('Mock 500')`
- Helper: `const maybeError = (rate = 0.05) => { if (Math.random() < rate) throw new Error('Mock 500'); }`
- Specific endpoint error: GET `/users/9999` → always 404 (untuk demo not-found state)
````

---

## Contoh Plan End-to-End

### Contoh 1: Form Login Prototype (Fast Path)

````markdown
## Plan Prototype: Form Login

**Level**: Fast (1 halaman, 1 resource)

### Komponen REUSE
| Komponen     | Path                          | Variant       |
|--------------|-------------------------------|---------------|
| InputField   | src/components/ui/Input.tsx   | email, password |
| Button       | src/components/ui/Button.tsx  | primary, fullwidth |
| Toast        | src/components/ui/Toast.tsx   | success, error |

### Komponen BARU
(none — semua reuse)

### URL & API Contract
| Method | URL                       | Request schema    | Response schema     | Latency | Errors      |
|--------|---------------------------|-------------------|---------------------|---------|-------------|
| POST   | /api/v1/auth/login        | LoginInputSchema  | LoginResponseSchema | 900ms   | 400, 401    |

### Zod Schemas
File `src/schemas/auth.ts`:
- `LoginInputSchema`: `{ email: z.string().email(), password: z.string().min(8) }`
- `LoginResponseSchema`: `{ data: { token: z.string(), user: UserSchema } }`

### Animation & UX
- Entry: fade-in page 200ms
- Loading: button spinner + disable + `aria-busy`
- Success: toast "Login berhasil" + redirect ke `/dashboard` setelah 500ms
- Error: toast "Email/password salah" + shake form 200ms
- Banner: "🧪 PROTOTYPE — Mock active"

### File Changes
```
src/
  api/
    client.ts                   [NEW]
    auth.ts                     [NEW]
  mocks/
    auth.mock.ts                [NEW]
  schemas/
    auth.ts                     [NEW]
  pages/
    Login.tsx                   [NEW]
  App.tsx                       [UPDATE] (route /login)
scripts/
  generate-openapi.ts           [NEW]
docs/shared/openapi.yaml        [GENERATED]
.env.example                    [UPDATE]
```

### Environment Variables
`VITE_USE_MOCK=true`, `VITE_API_BASE_URL=/api/v1`

### OpenAPI Generation
Endpoint: POST `/api/v1/auth/login` → di-generate ke `docs/shared/openapi.yaml`.

### Install
`pnpm add zod @asteasolutions/zod-to-openapi`
````

### Contoh 2: CRUD User Prototype (Standard Path)

(Untuk plan CRUD lengkap dengan list/detail/form/delete confirmation, layout deskripsi, animation per interaksi, mock fixture realistic 20 entries, dan integrasi 4 endpoint POST/GET/PATCH/DELETE — gunakan section template di atas sebagai building block. Sangat panjang kalau ditulis penuh di skill — saat butuh, AI generate sesuai struktur ini.)

### Contoh 3: Dashboard Multi-Widget (Full Path)

(Dashboard prototype dengan 4 widget [stat cards + chart + activity feed + filter date range], 3 modal action, role-based visibility. Wireframe desktop + mobile + empty + loading + error per widget. Animation spec detail per interaksi. Mock data realistic untuk 30 hari range. State management Zustand kalau perlu — research library kalau perlu lib baru seperti chart. Gunakan struktur full path.)

---

## Catatan Penggunaan

- **Fast path**: skip Layout Wireframe formal — cukup deskripsi 1 paragraf. Section 1-4 + 6 + 7 + 10 + 11 + **13 (minimal)** + **14 (session minimal)** + **15 (user journey prose 3-5 step)** + **16 (page status config 1 row)** minimum.
- **Standard path**: semua section base, Layout Tampilan boleh deskripsi (tanpa ASCII). Animation Spec ringkas (5-7 interaksi utama). **Section 13 standard granularity** (state transitions + domain rules + permission ringkas + 3 edge case). **Section 15 standard** (Mermaid sequence diagram happy path + 2 alternative + 1 decision point). **Section 16 standard** (tabel page status untuk 2-4 halaman utama).
- **Full path**: ASCII wireframe per halaman (desktop + mobile + min 1 state khusus). Animation Spec lengkap (semua interaksi). Research Findings kalau ada lib baru. **Section 13 full granularity** (state DILARANG + decision matrix + permission per field + 5+ edge case + consistency check). **Section 15 full** (Mermaid sequenceDiagram + flowchart full journey + cross-feature dependency tabel + cross-feature trigger tabel). **Section 16 full** (tabel page status untuk semua halaman + history transisi status di devlog).

---

## Section 13: Business Rules & State Audit — Template Detail per Level

### Level Minimal (Fast path) — Template

```markdown
## Business Rules & State

**File contract**: `docs/shared/business-rules.md`

### State Inventory
| State          | Deskripsi                         |
|----------------|-----------------------------------|
| anonymous      | Belum login                       |
| authenticated  | Token valid                       |
| expired        | Token expired (>24 jam)           |

### Critical Edge Case
**Skenario**: Login dengan password lama setelah ganti password baru
- Expected: 401 dengan message "Credentials invalid". TIDAK kasih hint password sudah diganti (security).

### Contract Test Cases (1)
- POST /auth/login dengan password lama → 401 + `error.code='INVALID_CREDENTIALS'`
```

### Level Standard — Template

```markdown
## Business Rules & State

**File contract**: `docs/shared/business-rules.md`

### State Inventory + Valid Transitions
| State    | Initial? | Terminal? | Deskripsi               |
|----------|----------|-----------|-------------------------|
| draft    | ✓        |           | User baru bikin         |
| pending  |          |           | Submitted               |
| approved |          | ✓         | Manager approved        |

| From    | To       | Trigger                      |
|---------|----------|------------------------------|
| draft   | pending  | User submit (form valid)     |
| pending | approved | Manager approve              |

### Domain Validation Rules
| Rule                              | Express-able di Zod | Lokasi                    |
|-----------------------------------|---------------------|---------------------------|
| endDate > startDate               | ✓                   | CreateOrderSchema.refine  |
| totalAmount ≤ stock               | ✓                   | CreateOrderSchema.refine  |

### Permission Matrix (Ringkas)
| Role    | view | create | edit (draft) | approve |
|---------|------|--------|--------------|---------|
| admin   | all  | ✓      | all          | ✓       |
| staff   | own  | ✓      | own          | -       |
| customer| own  | -      | -            | -       |

### Edge Cases (3)
1. **Stock habis saat form submit**
   - Expected: 409 "Stock changed", offer refresh button
2. **Customer view detail order user lain**
   - Expected: 403 "Forbidden", JANGAN expose existence (404 lebih aman)
3. **Approve order yang status sudah approved**
   - Expected: 409 "Order already approved", idempotent

### Contract Test Cases (5)
- POST /orders endDate < startDate → 400 + field='endDate'
- POST /orders total > stock → 409 + field='totalAmount'
- GET /orders/:id sebagai customer non-owner → 403/404
- POST /orders/:id/approve sebagai customer → 403
- POST /orders/:id/approve untuk approved order → 409
```

### Level Full — Template

Includes Standard + tambah:

```markdown
### DILARANG Transitions
| From      | To        | Alasan                                       |
|-----------|-----------|----------------------------------------------|
| approved  | draft     | Approved adalah terminal state               |
| rejected  | approved  | Rejected adalah terminal state               |
| pending   | draft     | Submitted state tidak boleh revert (audit)   |

### Permission Matrix (Full — per Action × Field Visibility)
| Role     | view (all fields) | view (limited)         | edit fields              |
|----------|-------------------|------------------------|--------------------------|
| admin    | ✓                 | -                      | all                      |
| manager  | own + team        | other team             | own                      |
| staff    | own               | other team (no amount) | own (no totalAmount)     |
| customer | own (no internalNotes) | -                  | -                        |

### Consistency Check dengan Modul Existing
**Modul mirip**: `inventory` (cek di Module Map CLAUDE.md)

| Aspek          | Inventory existing       | Prototype Order (proposed)      | Decision                |
|----------------|--------------------------|----------------------------------|-------------------------|
| ID field name  | `customerId`             | (pilih) `customerId`             | Konsisten ✓             |
| Status enum    | enum string lowercase    | enum string lowercase            | Konsisten ✓             |
| Error format   | `{ error: { code, message, field? } }` | (pilih) sama       | Konsisten ✓             |
| Pagination     | `meta: { page, totalPages, total }` | sama                  | Konsisten ✓             |
| Timestamp      | ISO 8601 UTC             | ISO 8601 UTC                     | Konsisten ✓             |

### Edge Cases (5+)
1-3. (dari Standard)
4. **Race condition: 2 manager approve order yang sama**
   - Expected: optimistic locking. First wins (200). Second gets 409 "Already approved by X".
5. **User delete account saat order pending**
   - Expected: order tetap exist, owner anonymized (`customerId='deleted_user'`), audit log dipertahankan.
6. **Approve order yang owner sudah resign**
   - Expected: tetap boleh approve. Tidak ada constraint owner harus aktif.

### Contract Test Cases (10+)
(Standard 5 + tambah:)
- Race condition: 2 approve concurrent → 1x 200, 1x 409
- PATCH /orders/:id by customer owner (status=draft) → 200
- PATCH /orders/:id by customer owner (status=pending) → 403 (tidak boleh edit setelah submit)
- View `internalNotes` field sebagai customer → field tidak ada di response
- Edit `totalAmount` sebagai staff → 403 + field='totalAmount'
```

---

## Template `docs/shared/business-rules.md` Lengkap (Generated dari Fase 3.5)

Template ini di-generate oleh command `/imp.prototype` di Fase 3.5 langkah 13d. Isi file resmi yang BE consume:

````markdown
# Business Rules: <fitur>

> **Status**: Prototype (source of truth, draft) — Last updated: <date>
> **Author**: <user> via /imp.prototype
> **Branch**: prototype/<slug>

## Overview
<deskripsi fitur 2-3 kalimat>

## State Machine
| State        | Deskripsi                                  | Initial? | Terminal? |
|--------------|--------------------------------------------|----------|-----------|
| draft        | Order baru dibuat, belum submit            | ✓        |           |
| pending      | Submitted, menunggu approval               |          |           |
| approved     | Approved by manager                        |          | ✓         |
| rejected     | Rejected by manager                        |          | ✓         |

### Valid Transitions (Standard+)
| From      | To        | Trigger / Condition                         |
|-----------|-----------|----------------------------------------------|
| draft     | pending   | User submit (form valid)                     |
| pending   | approved  | Manager approve (role=manager)               |
| pending   | rejected  | Manager reject (role=manager)                |

### DILARANG Transitions (Full)
| From      | To        | Alasan                                       |
|-----------|-----------|----------------------------------------------|
| approved  | draft     | Approved adalah terminal state               |
| rejected  | approved  | Rejected adalah terminal state               |

## Domain Validation Rules
| Rule                              | Express-able di Zod? | Lokasi                          |
|-----------------------------------|----------------------|----------------------------------|
| endDate > startDate               | ✓ (.refine)          | OrderSchema.refine()             |
| totalAmount ≤ stockAvailable      | ✓ (.refine async)    | OrderSchema.superRefine()        |
| Approval note required if role=admin | ✓ (.refine)       | OrderSchema.refine()             |
| Order tidak bisa diubah kalau status=pending tanpa cancel dulu | Prose | (lihat State Transitions) |

## Permission Matrix (Standard+)
| Role     | view  | create | edit (draft) | edit (pending) | approve | delete |
|----------|-------|--------|--------------|----------------|---------|--------|
| admin    | all   | ✓      | all          | all            | ✓       | ✓      |
| manager  | all   | ✓      | own          | -              | ✓       | -      |
| staff    | own   | ✓      | own          | -              | -       | -      |
| customer | own   | -      | -            | -              | -       | -      |

## Edge Cases
1. **User delete account saat order pending**
   - Expected: order tetap exist, owner = NULL (anonymized), audit log dipertahankan
   - Mock behavior: kalau user delete saat ada pending → tampilkan modal "X order pending, lanjut?"

2. **Stock habis saat form sedang diisi**
   - Expected: re-validate stock saat submit. Kalau habis → return 409 "Stock changed", offer refresh.
   - Mock behavior: random 5% form submit return 409 untuk demo

3. **Manager approve order yang owner-nya sudah resign**
   - Expected: tetap boleh approve. Tidak ada constraint owner harus aktif.

## Consistency Notes (Full)
> Kalau extend modul existing, dokumentasi konsistensi naming/rule:
- Naming: pakai `customerId` (selaras dengan modul Order existing), BUKAN `userId`
- Error format: `{ error: { code, message, field? } }` (selaras dengan API Patterns existing)
- Pagination: pakai `{ data, meta: { page, totalPages, total } }` (existing pattern)

## Session Management

### Role List
| Role     | Deskripsi                              | Inherit dari       |
|----------|----------------------------------------|--------------------|
| admin    | Full system access                     | -                  |
| manager  | Approval + own team                    | staff              |
| staff    | Operational + own data                 | customer           |
| customer | Self-service (view own only)           | -                  |

### Granular Permissions
| Permission           | admin | manager | staff | customer |
|----------------------|-------|---------|-------|----------|
| user.read            | ✓     | ✓ (team)| -     | -        |
| user.write           | ✓     | -       | -     | -        |
| order.read           | ✓     | ✓ (team)| ✓ (own)| ✓ (own) |
| order.write          | ✓     | -       | ✓ (own)| -       |
| order.approve        | ✓     | ✓       | -     | -        |
| order.delete         | ✓     | -       | -     | -        |

### Session Lifecycle
| State          | Trigger transisi ke state ini                | Trigger keluar dari state ini       |
|----------------|----------------------------------------------|-------------------------------------|
| anonymous      | initial / logout / session expired           | login berhasil → authenticated      |
| authenticated  | login berhasil                                | logout → anonymous; expired → expired |
| expired        | access token expired DAN refresh failed       | re-login → authenticated            |
| locked         | (Standard+) 5x salah password dalam 1 menit  | (Standard+) cooldown 5 menit → anonymous |

### Token Strategy (Standard+)
- **Access token**: JWT, expiry `1 jam` setelah login (configurable).
- **Refresh token**: opaque string, expiry `7 hari`.
- **Auto-refresh**: interceptor di `src/api/client.ts` cek `expiresAt` setiap request — kalau <5 menit sisa, panggil `/auth/refresh` dulu sebelum request asli.
- **Endpoint**: `POST /auth/refresh` body `{ refreshToken }` → return `SessionSchema` baru.

### Idle Timeout (Standard+)
- Durasi: `15 menit` tanpa activity (mouse move / keypress / API call).
- Implementasi: setTimeout reset setiap event activity. Saat expire → `logout()` + redirect ke `/login` + toast "Sesi expired karena tidak ada aktivitas".

### Multi-Tab Behavior (Full)
- Login di tab 1 → tab 2/3 auto-sync (storage event listener di `api/session.ts`).
- Logout di tab 1 → tab 2/3 force logout dengan toast "Anda logout di tab lain".

### Impersonation (Full)
- Endpoint: `POST /auth/impersonate/:userId` (admin only).
- Response: session baru dengan `originalUserId` field di JWT payload.
- Indikator UI: banner "👤 Impersonating <name>" + button "Exit impersonation".
- Audit log: setiap impersonate + exit di-log untuk forensik.

### Mock Accounts (WAJIB minimum 1 per role)
| Role     | Email                  | Password       | Permissions hardcoded                              |
|----------|------------------------|----------------|----------------------------------------------------|
| admin    | admin@imp.co.id        | prototype123   | (implicit: all)                                    |
| manager  | manager@imp.co.id      | prototype123   | user.read, order.read, order.write, order.approve  |
| staff    | staff@imp.co.id        | prototype123   | user.read, order.read, order.write                 |
| customer | customer@imp.co.id     | prototype123   | order.read                                         |

Helper `loginAs(role)` di `src/mocks/session.mock.ts` — cuma tersedia saat `USE_MOCK=true`.

### Storage Strategy
- **Prototype**: `localStorage` key `__prototype_session` (struktur match `SessionSchema`).
- **Production**: httpOnly cookie set oleh BE saat login + CSRF token di header. Function signature `getCurrentUser()` / `hasPermission(perm)` TIDAK berubah — komponen tidak refactor.

### Session-Related Edge Cases
1. **Token expired saat user lagi isi form panjang**
   - Expected: auto-refresh transparan (interceptor di `client.ts`). Kalau refresh juga fail → simpan draft form ke localStorage + redirect login + restore draft setelah login.
2. **User ganti password di tab 1, masih authenticated di tab 2**
   - Expected: BE invalidate semua refresh token saat ganti password → tab 2 saat refresh next, akan fail → force logout.
3. **User dapat akses URL yang butuh permission tidak dimiliki**
   - Expected: route guard cek `hasPermission()` di FE → tampilkan halaman 403 "Akses ditolak". BE TETAP enforce di server (defense in depth).

## User Journey & Flow

### Entry Point
- **Akses dari**: menu sidebar "Orders" (`/orders`) atau dashboard widget "Recent Orders" (deep link `/orders/:id`)
- **Prerequisite**: user authenticated (lihat Session Lifecycle) + role minimal `customer`

### Happy Path (Prose)
1. User klik menu "Orders" di sidebar
2. Sistem load list orders → GET `/api/v1/orders` (loading skeleton ≥300ms)
3. User klik tombol "Create Order" → modal create form muncul (fade-in 200ms)
4. User isi form (validation realtime via Zod `.refine()`)
5. User klik "Submit" → POST `/api/v1/orders`
6. Sistem return 201 + new order → success toast "Order created" (2.5s)
7. Sistem redirect ke `/orders/:newId` (detail page)

### Happy Path (Mermaid Sequence Diagram — Standard+)

```mermaid
sequenceDiagram
    actor User
    participant FE as Frontend
    participant API as API (mock/real)
    participant Store as Session Store

    User->>FE: Klik menu "Orders"
    FE->>API: GET /api/v1/orders
    API-->>FE: 200 + List orders
    FE-->>User: Render list (skeleton → data)

    User->>FE: Klik "Create Order"
    FE-->>User: Modal create form (fade-in 200ms)

    User->>FE: Isi form + Submit
    FE->>FE: Zod schema parse (validation)
    FE->>API: POST /api/v1/orders
    API-->>FE: 201 + new order
    FE-->>User: Toast success (2.5s) + redirect /orders/:id
```

### Alternative Flows

**Flow 1: Validation error (field invalid)**
1. User submit dengan field invalid (mis. `endDate < startDate`)
2. Zod `.refine()` catch error sebelum API call
3. FE highlight field merah + inline error message "endDate harus setelah startDate"
4. Submit button tetap enabled — user bisa edit + retry
5. User TETAP di form (tidak redirect)

**Flow 2: Stock habis saat submit (business rule)**
1. User submit form (form-side valid)
2. POST `/api/v1/orders` return 409 `{ error: { code: 'STOCK_CHANGED', field: 'totalAmount' } }`
3. FE tampilkan modal "Stock tidak cukup. Refresh harga?"
4. User klik "Refresh" → GET `/api/v1/products/:id` → update form dengan stock terbaru
5. User adjust totalAmount + Submit lagi

### Decision Points (Standard+)

**DP1: Role-based redirect setelah login**
- role=`admin` → `/admin/orders` (admin dashboard)
- role=`staff` → `/orders` (operational list)
- role=`customer` → `/orders/my` (own orders only)

**DP2: Permission gate di list page**
- `hasPermission('order.write')` → tampilkan tombol "Create Order"
- else → hide tombol, banner "Read-only access"

### Full Journey Map (Mermaid Flowchart — Full only)

```mermaid
flowchart TD
    Start([User di Dashboard]) --> ClickMenu[Klik 'Orders']
    ClickMenu --> LoadList[GET /api/v1/orders]
    LoadList --> Loading{Loading?}
    Loading -->|Yes| Skeleton[Render skeleton]
    Loading -->|Done| RenderList[Render list]
    Skeleton --> RenderList

    RenderList --> CheckEmpty{Data kosong?}
    CheckEmpty -->|Yes| EmptyState[Empty state + CTA Create]
    CheckEmpty -->|No| ShowList[Tabel orders]

    ShowList --> UserAction{User klik?}
    UserAction -->|Create| OpenModal[Modal create form]
    UserAction -->|Detail row| NavDetail[Redirect /orders/:id]
    UserAction -->|Delete| ConfirmDelete[Konfirmasi modal]
    EmptyState --> OpenModal

    OpenModal --> FillForm[User isi form]
    FillForm --> ValidateZod{Zod valid?}
    ValidateZod -->|No| ShowError[Inline error]
    ShowError --> FillForm
    ValidateZod -->|Yes| Submit[POST /api/v1/orders]

    Submit --> ApiResponse{Response?}
    ApiResponse -->|201| Success[Toast + redirect detail]
    ApiResponse -->|409 stock| StockModal[Modal 'Stock changed']
    ApiResponse -->|400 validation| ShowError
    ApiResponse -->|500| ErrorToast[Toast error + retry]

    StockModal --> RefreshStock[Refresh stock]
    RefreshStock --> FillForm

    Success --> End([Detail page /orders/:id])
    NavDetail --> End
```

### Exit Point
- **Success create**: redirect ke `/orders/:newId` (detail page)
- **Cancel modal**: tetap di list `/orders` (state form di-discard)
- **Browser back**: kembali ke previous route (Dashboard atau halaman sebelumnya)
- **Logout dari fitur**: clear session → redirect ke `/login`

### Cross-Feature Dependency (Full only)

| Fitur ini butuh   | Status di project | Lokasi di Module Map (CLAUDE.md) | Catatan                              |
|-------------------|-------------------|----------------------------------|--------------------------------------|
| Auth (login flow) | Ready             | `apps/auth/`                     | Pakai `useSession` store + `hasPermission` |
| Product Catalog   | Ready             | `apps/catalog/`                  | Pakai `getProductById()` untuk stock check |
| Cart              | NOT YET           | (akan dibuat di sprint berikut)  | Mock cart state di prototype, real ke `/cart/checkout` saat BE ready |
| Notification      | Ready             | `apps/notification/`             | Trigger notif "Order created" via `notify.send()` |

### Cross-Feature Trigger (Side Effects)

| Event di fitur ini       | Trigger fitur lain                            | Implementasi prototype |
|--------------------------|------------------------------------------------|------------------------|
| Order created (201)      | Notification → "New order #X" ke staff/admin   | Mock: console.log `[NOTIFY]` |
| Order approved           | Email → customer                                | Mock: console.log + toast "Email sent (mock)" |
| Order canceled           | Refund flow → `/api/v1/refunds`                 | Mock: dummy refund record |

## Contract Test Cases (untuk BE port)
> Test ini ditulis vanilla (no mock infra) supaya BE bisa port + run terhadap endpoint asli.

```typescript
// File: test/contract/orders.contract.spec.ts
// BE: ganti BASE_URL ke endpoint asli, jalankan dengan runner BE

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173/api/v1';

describe('Order business rules', () => {
  it('POST /orders rejects endDate < startDate (400)', async () => {
    const res = await fetch(`${BASE_URL}/orders`, {
      method: 'POST',
      body: JSON.stringify({ startDate: '2026-06-10', endDate: '2026-06-05', ...validRest }),
    });
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.code).toBe('VALIDATION_ERROR');
    expect(body.error.field).toBe('endDate');
  });

  it('POST /orders rejects total > stock (409)', async () => { /* ... */ });
  it('PATCH /orders/:id forbidden if status=approved (403)', async () => { /* ... */ });
  it('PATCH /orders/:id forbidden if role=customer (403)', async () => { /* ... */ });
  // ... 1 test per business rule
});

// File: test/contract/session.contract.spec.ts (WAJIB — 1 test per session lifecycle event)
describe('Session lifecycle', () => {
  it('POST /auth/login dengan kredensial valid → 200 + Session shape', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@imp.co.id', password: 'prototype123' }),
    });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data.user.role).toBe('admin');
    expect(body.data.token).toBeTruthy();
    expect(body.data.refreshToken).toBeTruthy();
    expect(new Date(body.data.expiresAt).getTime()).toBeGreaterThan(Date.now());
  });

  it('POST /auth/login kredensial salah → 401 INVALID_CREDENTIALS', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@imp.co.id', password: 'wrong' }),
    });
    expect(res.status).toBe(401);
    const body = await res.json();
    expect(body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('POST /auth/refresh dengan refresh token valid → 200 + new Session', async () => { /* ... */ });
  it('POST /auth/refresh refresh token expired → 401 INVALID_REFRESH_TOKEN', async () => { /* ... */ });
  it('GET /auth/me dengan Bearer token → 200 + SessionUser shape', async () => { /* ... */ });
  it('GET /auth/me tanpa token → 401', async () => { /* ... */ });
  it('POST /auth/logout → 204 + invalidate refresh token', async () => { /* ... */ });
  // Permission tests per role
  it('GET /api/v1/users as customer → 403 (no user.read permission)', async () => { /* ... */ });
});
```

## Migrasi ke Production
- BE WAJIB enforce rules di atas. Test case di section "Contract Test Cases" di-port ke BE.
- Saat BE jadi: jalankan test → semua PASS = rules enforced.
- **Session storage**: ganti `localStorage` key `__prototype_session` di `src/api/session.ts` dengan httpOnly cookie + CSRF token. Komponen yang panggil `getCurrentUser()` / `hasPermission()` TIDAK berubah.
- **Mock accounts → real users**: hapus `src/mocks/session.mock.ts`. BE seed initial users sesuai tabel "Mock Accounts" di atas (gunakan password yang strong, BUKAN `prototype123`).
- **Helper `loginAs`**: hapus quick-login buttons UI + function `loginAs` dari mock — itu cuma untuk demo prototype.
- **User Journey → E2E test**: section "User Journey & Flow" di-port ke E2E test suite (Playwright/Cypress). Mermaid sequence diagram bisa di-translate ke step-by-step test scenario. Cross-feature dependency di-validate dengan integration test.
- **Cross-feature trigger**: side effect yang di-mock (notification, email, audit log) WAJIB ke-wire ke real service di production. Cek tabel "Cross-Feature Trigger" untuk daftar trigger.
- Update file ini di branch BE: ubah `Status: Prototype` → `Status: Production (verified <date> di MR #<id>)`.
````

**Penggunaan**: command `/imp.prototype` di Fase 3.5 langkah 13d generate file `docs/shared/business-rules.md` mengikuti template di atas. Isi tiap section diisi dari hasil audit langkah 13a-13c (state inventory, domain rules, permission matrix, edge cases — sesuai granularity Fast/Standard/Full).

---

## Contoh End-to-End: 3 Prototype dengan Business Rules

### Contoh 1: Form Login Prototype (Fast) + Business Rules Minimal

**State**: anonymous → authenticated (via valid credentials), authenticated → expired (>24h), expired → anonymous (manual logout / auto)

**Critical edge case**: brute force login (5x salah dalam 1 menit → lockout 5 menit)

**Contract test**:
- POST /auth/login wrong password → 401
- POST /auth/login 6x dalam 1 menit → 429 "Too many attempts"
- POST /auth/refresh dengan token expired → 401 "Token expired, please re-login"

**Express-able di Zod**: `email: z.string().email()`, `password: z.string().min(8)`
**Prose-only**: rate limit logic (BE handle di middleware)

**User Journey (Fast — prose)**:
1. User buka `/login`
2. Isi email + password
3. Klik "Login" → POST `/auth/login`
4. Success → redirect ke `/dashboard` (atau `/admin/dashboard` kalau role=admin)
5. Error → toast + tetap di form

Entry: `/login` (direct URL) atau dari any protected route redirect. Exit: `/dashboard` atau role-based.

### Contoh 2: CRUD Order Prototype (Standard) + Business Rules Standard

**State machine**: draft → pending → (approved | rejected)

**Domain rules express-able**:
- `endDate > startDate`
- `totalAmount ≤ stockSnapshot`

**Domain rules prose-only**:
- Stock re-check saat submit (anti-race)
- Status transition: pending tidak bisa revert ke draft (audit)

**Permission**: admin all, staff own, customer own (view only)

**Edge cases**: stock habis saat submit, customer view order user lain (return 404 bukan 403 untuk hide existence), approve idempotent

**Contract test (5)**: lihat template Standard di atas

**User Journey (Standard — Mermaid sequence + 2 alternative flow)**:

```mermaid
sequenceDiagram
    actor User
    participant FE
    participant API
    User->>FE: Klik menu Orders
    FE->>API: GET /api/v1/orders
    API-->>FE: 200 + list
    User->>FE: Klik Create
    FE-->>User: Modal form
    User->>FE: Submit form
    FE->>FE: Zod validate
    FE->>API: POST /api/v1/orders
    API-->>FE: 201 + new order
    FE-->>User: Toast + redirect /orders/:id
```

Entry: menu sidebar `/orders`. Exit: `/orders/:newId` setelah create.

Alternative flows (2):
- Validation error: Zod catch sebelum API → field error inline
- Stock habis: API 409 → modal "Stock changed" + refresh option

Decision point (1): admin → admin view; staff → operational view; customer → own only.

### Contoh 3: Approval Workflow Dashboard (Full) + Business Rules Full

**State machine multi-step**: draft → submitted → reviewing → (approved | rejected | needs_revision) → (kalau revision: submitted lagi)

**Domain rules express-able**:
- `requestedAmount > 0`
- `attachments.length >= 1` (mandatory)
- `urgency: z.enum(['low', 'medium', 'high'])`
- `requestedAmount <= 10000000 || hasManagerSignoff === true` (high amount butuh manager signoff)

**Domain rules prose-only**:
- Multi-step approval: level 1 (team lead, <5M), level 2 (manager, 5M-50M), level 3 (director, >50M)
- Auto-escalate kalau idle >48 jam di level review
- Revision: max 3 kali, lebih dari itu auto-reject

**Permission**: full matrix per role × action × ownership × amount tier

**Edge cases (5)**:
1. Concurrent approval (2 approver level sama klik approve)
2. Approver resign saat request sudah submit
3. Requester edit setelah submit (DILARANG, harus reject + re-submit)
4. System auto-escalate saat reviewer di luar negeri (timezone)
5. Attachment di-delete dari storage sebelum approver review

**Consistency check**: align dengan modul Leave Request (existing) — naming, error format, level approval pattern

**Contract test (10+)**: lihat template Full di atas

**User Journey (Full — sequence + flowchart + cross-feature)**:

Mermaid sequenceDiagram (happy path approval):
```mermaid
sequenceDiagram
    actor Requester
    actor Reviewer
    participant FE
    participant API
    participant Notif

    Requester->>FE: Submit approval request
    FE->>API: POST /api/v1/approvals
    API-->>FE: 201 + status=submitted
    API->>Notif: Trigger notif ke reviewer level 1
    Notif-->>Reviewer: "New approval request"

    Reviewer->>FE: Buka /approvals/:id
    FE->>API: GET /api/v1/approvals/:id
    API-->>FE: 200 + detail
    Reviewer->>FE: Klik "Approve"
    FE->>API: POST /api/v1/approvals/:id/approve
    API-->>FE: 200 + status=reviewing→approved
    API->>Notif: Notif requester "Approved"
    Notif-->>Requester: Email + in-app notif
```

Mermaid flowchart (state machine + decision tree): lihat template Full di atas + branch needs_revision → kembali ke draft.

Cross-feature dependency:
| Fitur ini butuh        | Status      |
|------------------------|-------------|
| Auth + role management | Ready       |
| Notification module    | Ready       |
| Email service          | Ready       |
| Audit Log              | NOT YET     |
| File upload (attachments) | Ready    |

Cross-feature trigger:
| Event             | Trigger fitur lain                                    |
|-------------------|--------------------------------------------------------|
| Approval submitted| Notif → reviewer level 1                              |
| Approval approved | Notif → requester + log ke audit                      |
| Approval rejected | Notif → requester + log ke audit + email comment      |
| Auto-escalate     | Notif → reviewer level berikutnya (after 48h idle)    |

