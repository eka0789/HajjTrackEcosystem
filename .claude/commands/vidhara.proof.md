# /imp.proof — Formal Correctness Verification Command

Verifikasi formal correctness dari perubahan kode: $ARGUMENTS

> **Catatan**: Command ini membuktikan correctness kode secara formal menggunakan 5 jenis proof (Reverse, Contract, Boundary, Idempotency, Mutation).
> Setiap proof menggunakan metode **static analysis** (baca kode, trace logika) + **dynamic verification** (jalankan test, assertion).
> Command ini **read-only**: tidak membuat branch, tidak commit, tidak menulis devlog. Output hanya berupa laporan proof di terminal.
> Untuk code quality review, gunakan `/imp.review`. Untuk behavioral testing, gunakan `/imp.qa`.

$ARGUMENTS bisa berupa:
- Nama branch: verifikasi perubahan di branch tersebut vs base branch
- Nama file: verifikasi file tertentu
- Kosong: verifikasi perubahan di branch aktif vs base branch (main/master/develop)

## Fase 1 — Persiapan

1. **Tentukan scope verifikasi**:
   - Jika $ARGUMENTS adalah branch: `git diff main...<branch>` atau `git diff develop...<branch>`
   - Jika $ARGUMENTS adalah file: analisis file tersebut
   - Jika kosong: `git diff main...HEAD` (perubahan di branch aktif)
   → List semua file yang berubah beserta jenis perubahan (added/modified/deleted)

2. Baca CLAUDE.md untuk ingat konvensi project dan stack yang digunakan

3. Load skill `coding-standards` (WAJIB)

4. Load skill `testing-patterns` (WAJIB)

5. **Klasifikasi perubahan** — untuk setiap file yang berubah, identifikasi:
   - Apakah ada **operasi CRUD** (create, update, delete)? → relevan untuk Reverse Proof
   - Apakah ada **function/method baru atau diubah** dengan input validation, return types, atau class invariants? → relevan untuk Contract Proof
   - Apakah ada **input handling** (form, API, query params, file upload)? → relevan untuk Boundary Proof
   - Apakah ada **endpoint API, migration, event handler, atau scheduled task**? → relevan untuk Idempotency Proof
   - Apakah ada **state mutation** (database write, shared state, signal/event, cache)? → relevan untuk Mutation Proof

6. **Tentukan proof yang applicable** berdasarkan klasifikasi di step 5:
   → Hanya jalankan proof yang relevan — TIDAK semua 5 proof wajib dijalankan
   → Minimal 1 proof harus applicable. Jika tidak ada satupun yang relevan (misal: perubahan hanya dokumentasi/komentar): laporkan bahwa tidak ada proof yang applicable dan selesai
   → Catat alasan untuk setiap proof yang di-skip

### Routing — Proportional Verification

7. **Tentukan jalur verifikasi** berdasarkan jumlah file yang berubah:
   → **Scope kecil** (≤ 3 file): jalankan semua proof langsung tanpa agent → lanjut ke Fase 2
   → **Scope besar** (> 3 file): spawn agent `code-reviewer` untuk static analysis semua proof yang applicable, jalankan dynamic verification secara paralel → gabungkan hasil di Fase 4

## Fase 2 — Static Proof (Analisis Kode)

Untuk setiap proof yang applicable (dari step 6), lakukan analisis statis dengan membaca kode dan trace logika:

### 2A. Reverse Proof — Pembuktian Reversibility

Buktikan bahwa operasi dapat di-undo/reverse secara konsisten.

8. **Identifikasi operasi yang harus reversible**:
   - Create → apakah ada mekanisme delete yang mengembalikan state?
   - Update (A→B) → apakah sistem mendukung rollback (B→A)?
   - Delete → apakah soft delete? Apakah ada mekanisme restore?
   - Migration → apakah ada method `down`/`reverse`?
   - State transition → apakah setiap transisi punya inverse? (misal: publish→draft)

9. **Trace reverse path**:
   - Untuk setiap operasi create: baca kode delete — apakah benar-benar menghapus semua yang dicreate? (termasuk relasi, file upload, cache)
   - Untuk setiap operasi update: apakah ada audit trail atau versioning yang memungkinkan rollback?
   - Untuk setiap delete: apakah cascade delete benar? Apakah orphan records mungkin terjadi?
   - Untuk migration: baca method reverse — apakah benar-benar membalikkan perubahan schema?

10. **Evaluasi**: apakah state setelah create→delete sama dengan state sebelum create? Apakah ada side effect yang tidak ter-reverse (log, notification, counter)?

### 2B. Contract Proof — Pembuktian Kontrak

Buktikan bahwa function/method menghormati kontrak (precondition, postcondition, invariant).

11. **Identifikasi kontrak** untuk setiap function/method yang berubah:
    - **Preconditions**: validasi input apa yang di-enforce? (type check, range check, null check, permission check)
    - **Postconditions**: apa yang dijamin oleh return value? (tipe, format, range, never null)
    - **Class invariants**: setelah method dijalankan, apakah object masih dalam state valid?

12. **Verifikasi preconditions**:
    - Apakah semua parameter di-validasi sebelum digunakan?
    - Apakah ada path di mana input tidak tervalidasi bisa masuk ke business logic?
    - Django: apakah form/serializer validation lengkap? Laravel: apakah Form Request lengkap?
    - Apakah permission/authorization di-check sebelum operasi?

13. **Verifikasi postconditions**:
    - Apakah return type konsisten di semua path (termasuk error path)?
    - Apakah ada path yang return None/null padahal caller mengharapkan object?
    - Apakah response format konsisten (status code, data structure)?

14. **Verifikasi invariants**:
    - Apakah class fields tetap valid setelah setiap method call?
    - Apakah database constraints (unique, check, foreign key) dihormati?
    - Apakah ada method yang bisa meninggalkan object dalam state inconsistent? (misal: set field A tapi lupa set field B yang terkait)

### 2C. Boundary Proof — Pembuktian Boundary

Buktikan bahwa edge cases ditangani dengan benar.

15. **Identifikasi boundaries** untuk setiap input/parameter:
    - **Empty**: string kosong, list kosong, dict kosong, 0, None/null/undefined
    - **Maximum**: string sangat panjang, integer MAX, array sangat besar, file sangat besar
    - **Minimum**: negative numbers, tanggal di masa lalu, single character
    - **Special**: Unicode/emoji, HTML entities, SQL metacharacters, path traversal (`../`)
    - **Off-by-one**: pagination halaman terakhir, index terakhir array, batas kuota
    - **Type mismatch**: string di mana integer diharapkan, array di mana string diharapkan

16. **Trace handling** untuk setiap boundary:
    - Apakah ada validasi eksplisit yang menangani kasus ini?
    - Jika tidak ada validasi: apa yang terjadi? (crash, silent failure, data corruption?)
    - Apakah error message informatif untuk user?

17. **Identifikasi concurrent boundaries** (jika applicable):
    - Race condition pada concurrent access ke resource yang sama
    - Double submit pada form/endpoint yang sama
    - Concurrent update pada record yang sama

### 2D. Idempotency Proof — Pembuktian Idempotency

Buktikan bahwa operasi aman untuk di-repeat.

18. **Identifikasi operasi yang harus idempotent**:
    - API endpoint POST/PUT/DELETE — apakah calling 2x menghasilkan state yang sama dengan 1x?
    - Migration — apakah re-run aman? (apakah ada check `if not exists`?)
    - Event handler — apakah menerima event yang sama 2x menghasilkan side effect 2x?
    - Scheduled task/cron — apakah re-run dalam interval yang sama aman?
    - Form submission — apakah ada guard terhadap double submit?

19. **Trace idempotency mechanism**:
    - Apakah ada unique constraint yang mencegah duplikasi?
    - Apakah ada idempotency key atau deduplication logic?
    - Apakah operasi menggunakan `get_or_create`/`firstOrCreate`/`upsert` pattern?
    - Apakah ada redirect-after-POST pattern untuk form?
    - Apakah transaction digunakan untuk atomic operations?

20. **Identifikasi non-idempotent operations** yang bisa berbahaya:
    - Counter increment tanpa idempotency check
    - Notification/email sending tanpa deduplication
    - Payment processing tanpa idempotency key
    - Log/audit trail entries yang terduplikasi

### 2E. Mutation Proof — Pembuktian Correctness Mutasi

Buktikan bahwa state changes benar dan terisolasi.

21. **Identifikasi semua mutations** dalam perubahan kode:
    - Database writes (INSERT, UPDATE, DELETE)
    - File system changes (create, modify, delete files)
    - Cache mutations (set, delete, invalidate)
    - Session/state mutations
    - External service calls yang mengubah state (API calls, email sending)

22. **Verifikasi intentional mutations**:
    - Apakah setiap mutation didokumentasikan atau jelas dari nama function?
    - Apakah ada side effect tersembunyi? (signal/event yang trigger mutation lain)
    - Trace signal/event chain: apakah ada cascade mutation yang tidak diharapkan?
    - Django: cek `post_save`, `pre_delete` signals. Laravel: cek model events/observers.

23. **Verifikasi isolation**:
    - Apakah database operations dalam transaction? (atomicity)
    - Apakah shared state (global variable, class variable, cache) dimutasi dengan benar?
    - Apakah ada mutation ke data milik user/tenant lain? (data isolation)
    - Apakah ada mutation ke data di luar scope function? (unintended side effects)

24. **Verifikasi atomicity**:
    - Jika operasi melibatkan multiple writes: apakah semuanya dalam 1 transaction?
    - Jika salah satu write gagal: apakah semuanya di-rollback?
    - Apakah ada partial state yang bisa terjadi? (misal: order created tapi stock belum dikurangi)

## Fase 3 — Dynamic Verification

Untuk setiap proof yang applicable, jalankan verifikasi dinamis untuk mengkonfirmasi temuan static analysis:

25. **Jalankan test suite existing**:
    - Django: `uv run pytest --tb=short -q`
    - Laravel: `php artisan test --parallel`
    - Frontend: `pnpm test`
    → Catat hasil: berapa pass, fail, coverage

26. **Dynamic verification per proof type** (hanya untuk proof yang applicable):

    **Reverse Proof — Dynamic**:
    - Cek apakah ada test yang memverifikasi create→delete→verify_empty cycle
    - Cek apakah ada test yang memverifikasi update→revert→verify_original cycle
    - Cek apakah migration reverse berjalan: Django `uv run python manage.py migrate <app> <previous_migration> --plan` | Laravel cek method `down()` ada dan lengkap
    → Jika test tidak ada: catat sebagai gap, JANGAN tulis test baru (read-only command)

    **Contract Proof — Dynamic**:
    - Cek apakah ada test yang mengirim input invalid dan memverifikasi rejection
    - Cek apakah ada test yang memverifikasi return type consistency
    - Jalankan type checker jika tersedia: Python `uv run mypy <changed_files>` | TS `pnpm type-check`
    - Jalankan linter: Python `uv run ruff check <changed_files>` | PHP `./vendor/bin/pint --test` | TS `pnpm lint`
    → Type errors = contract violation evidence

    **Boundary Proof — Dynamic**:
    - Cek apakah ada test untuk empty input, null, max values
    - Cek apakah ada test untuk error scenarios (400, 404, 422 responses)
    - Grep test files untuk boundary keywords: `empty`, `null`, `None`, `zero`, `max`, `boundary`, `edge`
    → Jika boundary tests tidak ada: catat gap spesifik (boundary mana yang tidak tertest)

    **Idempotency Proof — Dynamic**:
    - Cek apakah ada test yang memanggil operasi 2x dan memverifikasi hasil sama
    - Cek unique constraints di database: Django `unique=True`, `UniqueConstraint` | Laravel `unique()` migration
    - Cek apakah ada `get_or_create`/`firstOrCreate`/`upsert` yang ditest
    → Jika idempotency tests tidak ada: catat sebagai gap

    **Mutation Proof — Dynamic**:
    - Cek apakah ada test yang memverifikasi side effects (signal, event)
    - Cek apakah ada test yang memverifikasi transaction rollback
    - Cek apakah ada test yang memverifikasi data isolation (user A tidak bisa akses data user B)
    - Grep test files untuk: `transaction`, `atomic`, `rollback`, `signal`, `event`
    → Jika mutation tests tidak ada: catat sebagai gap

## Fase 4 — Laporan Proof

27. Susun laporan formal correctness verification dengan format:

```
## Formal Correctness Proof Report

### Scope
- Branch: [nama branch]
- Base: [base branch]
- File yang diverifikasi: [jumlah] file
- Total perubahan: +[additions] -[deletions]

### Proof Applicability
| Proof Type  | Applicable | Alasan                        |
|-------------|------------|-------------------------------|
| Reverse     | Ya/Tidak   | [alasan relevan atau di-skip] |
| Contract    | Ya/Tidak   | [alasan relevan atau di-skip] |
| Boundary    | Ya/Tidak   | [alasan relevan atau di-skip] |
| Idempotency | Ya/Tidak   | [alasan relevan atau di-skip] |
| Mutation    | Ya/Tidak   | [alasan relevan atau di-skip] |

### Test Suite Baseline
- Test existing: [X pass, Y fail] (coverage Z%)
- Type check: [PASS/jumlah error]
- Linting: [PASS/jumlah error]

---

### [PROOF TYPE] Proof — [PROVEN / UNPROVEN / PARTIAL]

#### Static Analysis
[Penjelasan reasoning — apa yang dibuktikan dan bagaimana]

#### Evidence
- [bukti dari kode yang mendukung proof]
- [file:baris — referensi spesifik]

#### Dynamic Verification
- [hasil dari test/assertion yang mengkonfirmasi]
- [atau: gap — test coverage yang belum ada]

#### Gaps (jika PARTIAL/UNPROVEN)
- [apa yang belum bisa dibuktikan dan kenapa]
- [rekomendasi test/assertion yang perlu ditambahkan]

---

(ulangi section di atas untuk setiap proof yang applicable)

---

### Ringkasan

| Proof Type  | Status                        | Confidence  |
|-------------|-------------------------------|-------------|
| Reverse     | PROVEN/UNPROVEN/PARTIAL/SKIPPED | High/Medium/Low |
| Contract    | PROVEN/UNPROVEN/PARTIAL/SKIPPED | High/Medium/Low |
| Boundary    | PROVEN/UNPROVEN/PARTIAL/SKIPPED | High/Medium/Low |
| Idempotency | PROVEN/UNPROVEN/PARTIAL/SKIPPED | High/Medium/Low |
| Mutation    | PROVEN/UNPROVEN/PARTIAL/SKIPPED | High/Medium/Low |

### Confidence Level
- **High**: static analysis lengkap + dynamic verification pass + test coverage ada
- **Medium**: static analysis lengkap tetapi dynamic verification partial (beberapa test gap)
- **Low**: hanya static analysis tanpa dynamic verification, atau ada inkonsistensi

### Rekomendasi
1. [Rekomendasi perbaikan untuk proof yang UNPROVEN]
2. [Test yang perlu ditambahkan untuk meningkatkan confidence]
3. [Area yang perlu perhatian khusus]
```

28. **Jika ada proof UNPROVEN**: tampilkan warning di awal laporan dan jelaskan dampak potensial
29. **Jika semua proof PROVEN**: konfirmasi bahwa perubahan kode telah terverifikasi secara formal
