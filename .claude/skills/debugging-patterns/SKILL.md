---
name: debugging-patterns
description: Load skill ini saat menginvestigasi bug, error, crash, atau behavior yang tidak sesuai. Berisi teknik debugging sistematis, pola root cause umum per framework, dan strategi trace error untuk Django, Laravel, dan React/Next.js.
---

# Debugging Patterns — Teknik Investigasi Bug Sistematis

## Prinsip Dasar

- **Reproduksi sebelum investigasi** — jangan debug bug yang tidak bisa direproduksi
- **Satu perubahan per percobaan** — ubah satu variabel, cek hasilnya
- **Binary search** — persempit area masalah dengan membagi dua (bisect)
- **5 Whys** — tanya "kenapa?" sampai ketemu root cause, bukan symptom
- **Jangan asumsi** — verifikasi setiap hipotesis dengan bukti (log, test, data)

## Teknik Debugging

### 1. Stack Trace Analysis
- Baca dari **bawah ke atas** — baris terakhir adalah titik error, baris pertama adalah entry point
- Fokus pada kode **project** (bukan library/framework) — di situlah bug biasanya ada
- Cek apakah error message sudah cukup jelas — kadang solusi ada di pesan error

### 2. Git Bisect
- Jika bug baru muncul: gunakan `git bisect` untuk cari commit yang memperkenalkan bug
- `git bisect start` → `git bisect bad` (commit sekarang) → `git bisect good <commit-terakhir-ok>`
- Otomatis binary search sampai ketemu commit penyebab

### 3. Logging Strategy
- Tambahkan log di **boundary** (input masuk, output keluar, sebelum/sesudah transformasi)
- Log **data aktual**, bukan hanya "masuk sini" — tampilkan value, type, length
- Gunakan log level yang tepat: `debug` untuk trace, `error` untuk failure
- **Hapus log debug setelah selesai** — jangan commit log investigasi

### 4. Divide and Conquer
- Isolasi komponen: apakah bug di frontend, backend, database, atau integrasi?
- Test setiap layer secara independen
- Gunakan mock/stub untuk isolasi dependency

### 5. Rubber Duck Debugging
- Jelaskan alur kode baris per baris — seringkali bug terlihat saat menjelaskan
- Tulis narasi: "data masuk sebagai X, lalu di-transform jadi Y, lalu..."
- Titik di mana narasi tidak cocok dengan kode = kemungkinan bug

### 6. Data Flow Tracing
- Trace value dari **input → transformasi → output**, catat value dan type di setiap titik
- Buat tabel: | Titik | Expected | Actual | — temukan di mana data mulai menyimpang
- Cek data aktual di DB langsung — jangan percaya asumsi, query dan bandingkan
- Perhatikan edge case data: null vs empty string, 0 vs false, timezone naive vs aware, unicode
- Jika bug hanya muncul pada data tertentu: isolasi pola data penyebab, buat fixture yang mereproduksinya

### 7. Data-Independent Testing
- Test harus **self-contained** — setup data sendiri via fixture/factory, jangan bergantung pada data existing di DB
- Gunakan factory pattern: Django `baker.make()` / `factory_boy`, Laravel `Model::factory()`
- Test kondisi data spesifik: buat fixture yang mereplikasi exact state yang menyebabkan bug
- Jangan hardcode ID, timestamp, atau value yang bisa berubah — gunakan relative value
- Test harus bisa dijalankan di DB kosong dan tetap PASS (atau FAIL jika belum di-fix)

## Pola Bug Umum per Framework

### Django
- **ImportError / circular import** — cek urutan import, pindahkan import ke dalam function
- **MultipleObjectsReturned** — `get()` return lebih dari 1, gunakan `filter().first()` atau perbaiki data
- **IntegrityError** — constraint violation, cek unique constraint, foreign key, not null
- **N+1 query** — loop yang trigger query, gunakan `select_related()` / `prefetch_related()`
- **Migration conflict** — 2 migration dengan dependency sama, `makemigrations --merge`
- **Timezone naive vs aware** — `USE_TZ=True` tapi datetime tanpa timezone, gunakan `timezone.now()`
- **Permission denied** — `@login_required` / `@permission_required` salah konfigurasi
- **Template does not exist** — cek `TEMPLATES[DIRS]`, nama app di `INSTALLED_APPS`, folder templates

### Laravel
- **Class not found** — `composer dump-autoload`, cek namespace dan file path
- **SQLSTATE error** — cek query di `storage/logs/laravel.log`, validasi migration
- **TokenMismatchException** — CSRF token expired, cek `@csrf` di form
- **Mass assignment** — `$fillable` tidak lengkap, atau field yang di-guard
- **Route model binding fail** — model tidak ditemukan, cek route parameter name vs model
- **Queue job fail** — cek `failed_jobs` table, baca exception message
- **Cache stale** — `php artisan cache:clear`, `php artisan config:clear`
- **Validation error silent** — cek apakah `$request->validated()` dipanggil

### React / Next.js
- **Hydration mismatch** — server dan client render berbeda, cek `useEffect` vs `useState` initial
- **Infinite re-render** — `useEffect` dependency array salah, state update di render body
- **Stale closure** — state lama di event handler, gunakan ref atau functional update
- **Module not found** — cek path import, case sensitivity (Linux vs macOS)
- **API route 405** — method tidak match (GET vs POST), cek route handler export
- **Build error static export** — `generateStaticParams` missing, dynamic route tanpa fallback
- **Memory leak** — cleanup function di `useEffect` tidak ada, event listener tidak di-remove

## Teknik Trace per Layer

### Database
- Django: `from django.db import connection; print(connection.queries)` atau django-debug-toolbar
- Laravel: `DB::enableQueryLog(); ... DB::getQueryLog();`
- Cek `EXPLAIN` untuk query lambat — apakah full table scan? missing index?
- Cek data aktual di database — apakah sesuai ekspektasi?

### API / HTTP
- Cek request: method, URL, headers, body — apakah sesuai spec?
- Cek response: status code, headers, body — apakah sesuai ekspektasi?
- Django: test client `self.client.get()` / `self.client.post()`
- Laravel: `$this->getJson()` / `$this->postJson()`
- Gunakan `curl -v` untuk debug raw HTTP

### Frontend
- Browser DevTools: Console, Network, React DevTools
- Cek state dan props di React DevTools — apakah data yang diterima benar?
- Network tab: apakah API call berhasil? response body sesuai?
- Console: apakah ada warning/error yang terlewat?

## Checklist Investigasi

Sebelum menyimpulkan root cause, pastikan:
- [ ] Bug berhasil direproduksi secara konsisten
- [ ] Stack trace sudah dibaca dan dipahami
- [ ] Alur kode sudah di-trace dari input ke error
- [ ] Data aktual sudah diperiksa (bukan asumsi)
- [ ] Data flow sudah di-trace dari sumber ke output (jika bug terkait data)
- [ ] Root cause ditemukan (bukan hanya symptom)
- [ ] Cek apakah bug juga ada di tempat lain (grep pattern)
- [ ] Test case yang mereproduksi bug sudah ditulis (data-independent, pakai fixture/factory)

## Anti-Pattern Debugging

- **Shotgun debugging** — ubah banyak hal sekaligus tanpa pahami akar masalah
- **Debug by printf everywhere** — tambah print/log di mana-mana tanpa strategi
- **Fix symptom** — tambah try/except untuk suppress error tanpa fix penyebab
- **Blame the framework** — asumsi bug di library sebelum cek kode sendiri
- **Debug di production** — selalu reproduksi di local/staging dulu
