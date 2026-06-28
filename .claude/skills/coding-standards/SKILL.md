---
name: coding-standards
description: SELALU load skill ini saat menulis, memodifikasi, review, atau refactor kode apapun. Berisi standar kualitas kode wajib perusahaan berdasarkan prinsip Clean Code (Robert C. Martin) — mencakup naming, functions, comments, formatting, error handling, testing, classes, dan code smells.
---

# Coding Standards — Standar Kualitas Kode Wajib

## Aturan Kuantitatif

- Maksimal baris per file: **400 baris** — pecah jika lebih
- Maksimal baris per function: **30 baris** — pecah jika lebih
- Maksimal level indentasi: **4 level** — refactor jika lebih dalam
- Panjang baris: ikuti standar bahasa — Python: **88** karakter, JS/TS: **80** karakter, PHP: **120** karakter
- Type hints/annotations **WAJIB** di semua function (parameter + return type)
- Docstring/JSDoc/PHPDoc **WAJIB** di semua public function dan class
- Gunakan early returns, hindari nested conditionals
- Selalu gunakan kurung kurawal pada blok control flow, meskipun hanya satu baris

## Penamaan (Naming Convention)

### Python
- `snake_case` untuk variable dan function
- `PascalCase` untuk class
- `UPPER_SNAKE_CASE` untuk konstanta
- Boolean prefix: `is_`, `has_`, `can_`, `should_`

### JavaScript / TypeScript
- `camelCase` untuk variable dan function
- `PascalCase` untuk class dan component
- `UPPER_SNAKE_CASE` untuk konstanta
- Boolean prefix: `is`, `has`, `can`, `should`
- Custom hooks prefix: `use` (contoh: `useAuth`)
- Event handler prefix: `handle` (contoh: `handleClick`)

### PHP
- `PascalCase` untuk class, enum, interface, trait
- `camelCase` untuk method dan function
- `snake_case` untuk variable dan kolom database
- `UPPER_SNAKE_CASE` untuk konstanta
- Boolean prefix: `is_`, `has_`, `can_`, `should_`

### URL endpoint
- `kebab-case` (contoh: `/user-profile/`)

### Prinsip Penamaan
- Gunakan nama yang deskriptif dan intention-revealing — hindari `data`, `info`, `temp`
- Satu kata per konsep secara konsisten (pilih `fetch` ATAU `retrieve`, jangan campur)
- Gunakan domain names (istilah bisnis) dan solution domain names (`Factory`, `Strategy`)
- Nama function harus menyebut efek samping — `saveOrder()` bukan `process()`
- Hindari encoding tipe (Hungarian notation) — IDE modern sudah menampilkan tipe
- Variabel global: nama panjang dan jelas. Loop lokal: boleh pendek (`i`, `x`)

## Functions

- **Do One Thing** — jika butuh kata "dan" untuk menjelaskan, pecah
- **One Level of Abstraction** — jangan campur high-level orchestration dengan low-level detail
- **Stepdown Rule** — susun dari high-level ke detail (fungsi publik di atas, helper di bawah)
- Idealnya 0-2 argumen; jika lebih, gunakan objek parameter
- **DILARANG** flag argument boolean — pecah jadi 2 fungsi
- **Command Query Separation** — pisahkan fungsi yang mengubah state dari yang mengembalikan data
- Hindari side effects tersembunyi — jika ada, nama harus mencerminkannya

## Classes & Objects

- **Single Responsibility Principle** — setiap class fokus pada satu aktor/stakeholder
- Ukur dari jumlah tanggung jawab, bukan baris kode
- Kohesi tinggi — jika method hanya pakai sebagian field, pindahkan ke class lain
- Urutan: field → metode publik → helper (stepdown rule)
- Encapsulasi field/method dengan modifier akses yang tepat
- **Law of Demeter** — hindari train wreck `a.getB().getC().doX()`
- Isolasi area yang sering berubah dalam modul khusus
- Gunakan Dependency Injection — hindari instansiasi manual dalam class

## Error Handling

- Gunakan exception, bukan return code atau nilai sentinel (`-1`, `null`)
- Exception harus punya pesan kontekstual dan tipe yang jelas
- **JANGAN** return null — gunakan Null Object, Optional, atau throw exception
- **JANGAN** pass null — validasi di awal dan throw exception
- Pisahkan error handling dari logika utama — extract try/catch ke fungsi terpisah
- Definisikan exception berbasis domain (misal `InsufficientFunds`, bukan generic `RuntimeError`)

## Comments

- Kode harus self-documenting melalui penamaan yang baik
- Komentar yang baik: intent, trade-off bisnis, warning konsekuensi, TODO dengan tiket
- **HAPUS**: komentar obsolete, redundant, commented-out code, journal comments
- Jangan gunakan komentar sebagai pengganti refactor — perbaiki kode-nya
- Docstring wajib untuk public API, opsional untuk internal yang sudah jelas

## Formatting

- Vertical: baris kosong antar konsep, rapat untuk kode terkait
- Newspaper metaphor: ide utama di atas, detail di bawah
- Deklarasi dan penggunaan harus berdekatan
- Horizontal: spasi di sekitar operator, setelah keyword dan koma, tidak ada trailing whitespace
- Ikuti formatter otomatis (Black/Ruff untuk Python, Prettier untuk JS/TS, Pint untuk PHP)

## Testing

- Test harus validate **behavior**, bukan implementation detail
- Pola **Given-When-Then** (atau Arrange-Act-Assert)
- Test harus **F.I.R.S.T**: Fast, Independent, Repeatable, Self-validating, Timely
- Satu konsep per test — pecah skenario kompleks
- Test boundary conditions (min, max, kosong, edge case)
- Coverage: **80%** minimum kode baru, **100%** endpoint dan critical paths
- Bug = tambah test untuk mencegah regresi

## Code Smells — Deteksi & Perbaiki

- **Duplikasi** — ekstrak ke fungsi/class; duplikasi halus = sumber bug
- **Dead code** — hapus (fungsi, class, config, feature toggle yang tak terpakai)
- **Feature Envy** — pindahkan logika ke class yang datanya dipakai
- **Kode di abstraksi yang salah** — detail rendah jangan di API level tinggi
- **Artificial coupling** — gunakan event/interface untuk komunikasi longgar
- **Magic numbers** — ganti dengan named constant
- **Negative conditionals** — `if (isSuccess)` bukan `if (!isError)`
- **Hidden temporal coupling** — paksa urutan lewat API (builder, state machine)
- **Selector arguments** — ganti switch panjang dengan polymorphism

## Systems & Architecture

- Pisahkan konstruksi/wiring dari penggunaan (Separation of Main)
- Factory untuk memisahkan instansiasi dari penggunaan
- Cross-cutting concerns (logging, security) via AOP/decorator/middleware
- Jangan mulai microservice sebelum butuh — boundary bersih dulu
- Test-drive arsitektur — buat integration test untuk validasi wiring

## Concurrency

- Pisahkan kode concurrent dari sequential
- Gunakan immutable data atau copy-on-write — hindari shared mutable state
- Setiap thread memproses unit data lengkap secara mandiri
- Gunakan library teruji (executor, future, lock) — jangan buat primitif baru
- Validasi versi single-thread terlebih dahulu sebelum tambah threading

## Boundaries

- Bungkus third-party library dalam adapter — tipe eksternal jangan menyebar ke domain
- Learning test untuk memahami API library — jaring pengaman saat upgrade
- Definisikan kontrak (interface, DTO) terlebih dahulu jika kode belum ada

## Micro-Commit

- **1 task = 1 commit** — jangan campur fitur berbeda dalam 1 commit
- Format conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
- Setiap commit harus bisa di-revert tanpa merusak fitur lain
- JANGAN commit kode yang broken atau belum selesai
- JANGAN tambahkan `Co-Authored-By` di commit message

## YAGNI (You Aren't Gonna Need It)

- JANGAN buat fitur yang tidak diminta secara eksplisit
- JANGAN buat abstraksi prematur — 3 baris kode serupa lebih baik dari abstraksi yang belum perlu
- Perbaiki **root cause**, bukan patch sementara
- JANGAN design untuk kebutuhan masa depan yang belum ada

## Code Generation

- Semua kode harus **lengkap** dan **production-ready**
- DILARANG placeholder (`# TODO`, `pass`, `...`, `// implement later`, `// FIXME`)
- DILARANG kode stub atau contoh yang tidak bisa jalan
- Ikuti pattern yang sudah ada di codebase

## Preservasi Kode Existing

Saat memodifikasi file yang sudah ada, WAJIB ikuti aturan berikut:

- **WAJIB baca file existing** dengan `Read` sebelum memodifikasi — pahami semua fungsi, class, dan import yang sudah ada
- **Gunakan `Edit` (patch targeted)**, BUKAN `Write` (replace seluruh file), untuk file yang sudah ada — `Write` hanya untuk file BARU
- **JANGAN hapus atau replace** fungsi, method, class, route, atau import yang sudah ada kecuali secara eksplisit diminta di task/plan
- **JANGAN ubah signature** (nama fungsi, parameter, return type) fungsi existing tanpa grep semua caller terlebih dahulu
- **Hanya tambahkan atau modifikasi** kode yang relevan dengan task — sisanya HARUS tetap utuh
- Jika perlu mengubah fungsi existing: **modifikasi bagian yang relevan saja**, jangan tulis ulang seluruh fungsi
- Jika menambahkan ke file koleksi (urls.py, __init__.py, routes.php, index.ts): **append/insert** entry baru, JANGAN tulis ulang seluruh file

## Bahasa

- Komunikasi dengan user: **Bahasa Indonesia**
- Kode dan komentar di kode: **English**

## Aturan Wajib

- JANGAN ubah file migration tanpa diskusi tim
- JANGAN commit langsung ke branch `main` atau `develop`
- JANGAN hapus data production tanpa backup
- JANGAN simpan credentials di kode — gunakan `.env` atau environment variables
- Selalu jalankan test sebelum commit
- Selalu buat branch baru untuk setiap fitur
