---
description: Ubah status development per halaman di prototype (PrototypeBanner). Batch update beberapa halaman sekaligus + audit ke devlog. Argumen: list pasangan URL pathname dan status baru.
---

## Input User

```text
$ARGUMENTS
```

Format argumen — pasangan `<URL pathname> <new-status>` dipisah newline atau koma. Beberapa contoh valid:

```
/dashboard ready
/orders ready
/reports progress
```

Atau koma-separated:

```
/dashboard ready, /orders ready, /reports progress
```

Atau arrow style:

```
/dashboard → ready
/orders → ready
```

`new-status` WAJIB salah satu dari: `progress` / `ready` / `done`.

Jika $ARGUMENTS kosong → tampilkan **status saat ini** untuk semua halaman (read-only report), lalu `AskUserQuestion` apakah mau ubah status (kalau ya, minta input pair).

## Tujuan

Command ini ubah file config status (`src/config/page-status.ts` untuk SPA atau `public/js/config/page-status.js` untuk HTML native) yang dipakai `PrototypeBanner` untuk render 3 status:

| Status | Label | Warna | Arti |
|---|---|---|---|
| 🟡 `progress` | In Progress | amber | UI masih iterasi — JANGAN handover BE |
| 🔵 `ready` | Ready for Development | blue | UI final + spec stable → BE bisa mulai implement |
| 🟢 `done` | Selesai Develop | emerald | BE implement live + contract test pass di prod |

Tim dev/PM lihat banner di browser untuk tau per halaman: mana yang ready handover, mana yang masih iterasi, mana yang sudah live.

## Fase 1 — Validasi Input & Setup

1. **Cek apakah project punya prototype config**:
   - SPA: cek `src/config/page-status.ts` (atau `.js`)
   - HTML native: cek `public/js/config/page-status.js` atau `static/js/config/page-status.js`
   - Kalau tidak ada → **STOP**: "Config `page-status` tidak ditemukan. Project ini belum punya prototype yang di-generate via `/imp.prototype`. Run `/imp.prototype <fitur>` dulu."

2. **Cek branch aktif**:
   - Kalau branch bukan `prototype/*` → **WARNING**: "Branch aktif bukan `prototype/*`. Status changes biasanya di-track di branch prototype yang aktif. Lanjut?" → `AskUserQuestion` confirm/cancel.
   - Kalau branch protected (main/master/develop) → **STOP** sesuai aturan hook PreToolUse.

3. **Parse $ARGUMENTS**:
   - Kalau kosong → skip ke Fase 2 (report mode).
   - Kalau ada → parse pair `<URL> <status>`, validate:
     - URL WAJIB dimulai `/` (path absolute)
     - Status WAJIB salah satu: `progress` / `ready` / `done` (lowercase)
     - Kalau invalid → `AskUserQuestion` minta clarification per pair yang invalid

## Fase 2 — Mode Report (kalau $ARGUMENTS kosong)

4. **Baca config saat ini**:
   - Parse `PAGE_STATUS` array dari file config
   - Render tabel terminal-friendly:

```
Status Halaman Prototype (branch: prototype/order-management)
================================================================
🟢 Selesai Develop (2)
   /login                     done       (BE live di MR #!42, 2026-06-01)
   /auth/refresh              done       (BE live di MR #!43, 2026-06-02)

🔵 Ready for Development (3)
   /dashboard                 ready      (UI final 2026-06-05, PM approve @andi)
   /orders                    ready      (UI final 2026-06-06)
   /orders/:id                ready      (UI final 2026-06-06)

🟡 In Progress (2)
   /reports                   progress   (draft iterasi)
   /settings                  progress   (draft iterasi)
```

   - Detail kolom "info" di-pull dari devlog section "Status Transitions" terakhir.

5. **`AskUserQuestion`** lanjutkan:
   - **Ubah status sekarang**: minta input pair (lompat ke Fase 3)
   - **Lihat history lengkap**: read devlog section "Status Transitions" → render history flat list
   - **Selesai**: exit

## Fase 3 — Pre-transition Checklist (panduan, bukan auto-enforce)

6. Untuk **setiap pair** yang akan di-update, tampilkan checklist sesuai target status. Dev verify manual via `AskUserQuestion`:

   **Target `progress` → `ready`** (pindah artinya: UI siap handover BE):
   - [ ] UI sudah final untuk halaman ini (tidak ada wireframe placeholder)?
   - [ ] `docs/shared/business-rules.md` sudah punya section terkait (state machine + permission + journey)?
   - [ ] `src/schemas/<resource>.ts` Zod schema sudah define + `.refine()` untuk business rules?
   - [ ] Contract test stubs sudah di `test/contract/<resource>.contract.spec.ts`?
   - [ ] Stakeholder (PM/lead) sudah approve via Slack/Notion/verbal? **Sebutkan approver email**.
   - [ ] Spec stable berapa hari sejak last edit business-rules.md? (recommendation: ≥2 hari)

   **Target `ready` → `done`** (pindah artinya: BE sudah live):
   - [ ] BE sudah implement endpoint sesuai `docs/shared/openapi.yaml`?
   - [ ] BE port contract test → run terhadap endpoint asli → semua PASS?
   - [ ] Production deploy sudah masuk? Sebutkan MR/release URL.
   - [ ] FE sudah switch `*USE_MOCK=false` untuk halaman ini? (atau env global)
   - [ ] Manual QA sudah test happy path + 1-2 alternative flow?

   **Target `*` → `progress`** (rollback ke iterasi):
   - [ ] Alasan rollback? (mis. spec berubah, stakeholder request perubahan, contract test fail)
   - [ ] Apakah BE sudah implement? Kalau iya, mereka tahu? **Sebutkan komunikasi yang sudah dilakukan**.

   → Kalau dev pilih "skip checklist" — TETAP lanjut, tapi catat di devlog "checklist di-skip".

7. **Konfirmasi final** via `AskUserQuestion`:
   - Tampilkan summary perubahan: "Akan ubah N halaman: `/dashboard` progress→ready, `/orders` progress→ready, ..."
   - Approver email (hasil dari checklist)
   - Konfirmasi: lanjut update / cancel

## Fase 4 — Update Config File

8. **Read file config** dengan tool `Read`.

9. **Edit dengan tool `Edit`** (per pair, gunakan `replace_all=false` untuk targeted change):
   - Search line `{ pattern: '<URL>', status: '<old>' }` → replace dengan `{ pattern: '<URL>', status: '<new>' }`
   - **Kalau URL belum ada di config**: tambah entry baru di posisi tepat (`done` di atas, `ready` di tengah, `progress` di bawah supaya prefix match urutan benar)
   - **JANGAN** Write file ulang — pakai Edit targeted supaya tidak hapus entry lain.

10. **Verify perubahan**:
    - Re-read file config
    - Cek semua pair sudah ke-apply
    - Cek file masih valid TypeScript/JavaScript (Bash: `node --check` atau `tsc --noEmit`)

## Fase 5 — Audit ke Devlog

11. **Load skill `sop-devlog`** + identifikasi file devlog:
    - File: `docs/devlogs/<branch-name>.md` (sesuai konvensi sop-devlog)
    - Kalau belum ada → **STOP**: "Devlog belum di-create. Run `/imp.prototype` dulu untuk generate atau buat manual."

12. **Tambah section "Status Transitions"** kalau belum ada. Format:

```markdown
## Status Transitions

History perubahan status halaman prototype (newest first). Setiap entry di-record otomatis oleh `/imp.prototype-status`.

### 2026-06-08 14:30 — by developer@impstudio.co.id

**Approver**: pm-andi@impstudio.co.id (verbal di Slack #design-review)

| URL                | From      | To        | Catatan                                    |
|--------------------|-----------|-----------|--------------------------------------------|
| `/dashboard`       | progress  | ready     | UI final + spec stable 3 hari + PM approve |
| `/orders`          | progress  | ready     | UI final + business-rules section "Order" stable |
| `/orders/:id`      | progress  | ready     | UI final, contract test 10/10 ready        |

**Checklist verified**: ✅ UI final, ✅ business-rules.md, ✅ Zod schema, ✅ contract test, ✅ stakeholder approve, ✅ spec stable 3 hari

---

### 2026-06-01 10:15 — by developer@impstudio.co.id

**Approver**: -

| URL          | From      | To       | Catatan                  |
|--------------|-----------|----------|--------------------------|
| `/login`     | ready     | done     | BE live di MR #!42       |
| `/auth/*`    | ready     | done     | BE live di MR #!43       |
```

13. **Edit devlog dengan tool `Edit`**:
    - Find marker "## Status Transitions" → kalau ada, prepend new entry setelah heading
    - Kalau tidak ada → append section baru di akhir devlog

## Fase 6 — Commit & Output

14. **Stage changes**:
    - File config (`src/config/page-status.ts` atau equivalent)
    - File devlog (`docs/devlogs/<branch>.md`)

15. **Commit dengan conventional commits**:
    - Format: `chore(prototype): <ringkas perubahan>` — mis. `chore(prototype): /dashboard /orders ready for development`
    - Body: list pair perubahan + approver
    - **JANGAN tambahkan `Co-Authored-By`**.

16. **Output ke user** — ringkasan:

```
✅ Status halaman prototype updated:

🔵 → Ready for Development (3 halaman)
   /dashboard, /orders, /orders/:id

🟢 → Selesai Develop (0 halaman)

🟡 → In Progress (rollback) (0 halaman)

📝 Devlog audit: docs/devlogs/prototype-order-management.md (section "Status Transitions")
🔍 Verify visual: jalankan dev server + cek banner segitiga pojok kiri-atas per halaman

Saat semua halaman = done + *USE_MOCK=false → hapus PrototypeBanner dari layout.
```

## Edge Cases

- **URL pattern dengan `:id` placeholder** (mis. `/orders/:id`): match sebagai prefix `/orders/`. Saat banner resolve status untuk route `/orders/abc-123`, prefix match akan jalan. Tidak perlu treatment khusus.
- **URL clash** (mis. `/orders` dan `/orders/new` punya status berbeda): config WAJIB urut **paling spesifik dulu**. Kalau dev mark `/orders/new` ke `done` dan `/orders` ke `progress`, command **WARNING** soal urutan + tawarkan auto-reorder.
- **Halaman tidak ada di config** tapi diubah ke status non-default: command kasih opsi `add` (tambah entry) vs `cancel`.
- **Dev coba mark `done` tapi env masih `*USE_MOCK=true`**: kasih warning "Halaman ini akan dipanggil dengan mock, tapi status mark sebagai BE live. Konsisten?"
- **Bulk rollback ke `progress`**: kalau >3 halaman di-rollback sekaligus, tampilkan extra warning + minta alasan tertulis (masuk devlog).

## DILARANG

- ❌ **Ubah file lain** selain `page-status` config + devlog. JANGAN sentuh `business-rules.md`, Zod schemas, atau komponen.
- ❌ **Skip devlog audit** — itu satu-satunya audit trail. Tanpa devlog, dev/PM lain tidak tahu kapan & kenapa status berubah.
- ❌ **Auto-enforce checklist** — checklist itu PANDUAN, bukan gate technical. Trust dev judgment + audit trail.
- ❌ **Tambah field custom** ke `PAGE_STATUS` entry (history, prerequisites, dll). Config tetap simple. History masuk devlog, bukan config.
- ❌ **Commit tanpa devlog update** — selalu 2 file: config + devlog.
