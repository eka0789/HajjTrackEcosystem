# /imp.security — Security Audit Command

Lakukan audit keamanan pada: $ARGUMENTS

## Fase 1 — Persiapan
1. **Guard input**: Jika $ARGUMENTS kosong → audit seluruh codebase. Jika berisi path/modul spesifik → fokuskan audit ke scope tersebut.
2. Baca CLAUDE.md untuk ingat konvensi project dan stack yang digunakan
3. Load skill `security-auth-checklist` (WAJIB)
4. Load skill `security-vulnerability-patterns` (WAJIB)
5. Load skill `coding-standards` (WAJIB)

### Routing — Proportional Audit
Tentukan scope audit untuk memutuskan apakah perlu spawn agent:
- **Scope kecil** (1-2 file/modul spesifik): jalankan audit langsung tanpa agent → lanjut ke Fase 2
- **Scope besar** (seluruh codebase, >5 file, atau $ARGUMENTS kosong): spawn agent `security-auditor` → agent menjalankan Fase 2 (Research) dan Fase 4 (Static Analysis), kamu jalankan Fase 3 (Dependency Audit) secara paralel → gabungkan hasil di Fase 5

## Fase 2 — Research & Reconnaissance
5. **Inventory stack & versions**:
   - Baca `package.json`, `pyproject.toml`, `composer.json` → extract exact versions dari framework utama dan library kritis (ORM, auth library, file upload, payment, HTTP client)
   - Baca config files (Django `settings.py`, Laravel `config/`, `next.config.*`) → identifikasi fitur yang aktif (file upload, WebSocket, queue workers, scheduled tasks)
   - Catat daftar: `[package@version]` untuk semua dependency kritis

6. **CVE lookup** (maks 5 `WebSearch` calls, fokus top dependencies):
   - WebSearch CVE/security advisory untuk framework utama + versi yang ditemukan di step 5
   - Contoh query: `"django 4.2 CVE 2024 2025"`, `"next.js 14 security vulnerability"`, `"laravel 11 CVE"`
   - WebSearch juga untuk library kritis yang ditemukan (auth, file processing, payment SDK)
   - Catat semua CVE yang relevan dengan versi yang dipakai project
   → Jika WebSearch tidak tersedia atau gagal: skip, lanjut ke step berikutnya

7. **Attack surface mapping**:
   - Grep semua route/endpoint definitions → buat daftar endpoint
   - Klasifikasi setiap endpoint: public (tanpa auth) vs protected (dengan auth)
   - Identifikasi entry points berisiko tinggi:
     - File upload endpoints
     - Payment/transaction endpoints
     - User input forms yang menyimpan ke database
     - API endpoints yang return sensitive data
     - WebSocket/real-time endpoints
     - Cron jobs/queue workers yang proses external data
   - Catat endpoint public yang menerima user input → ini prioritas utama untuk Fase 4 (Static Analysis)

8. **Third-party integration audit**:
   - Identifikasi external services yang dipakai (payment gateway, email service, cloud storage, OAuth providers, analytics)
   - Grep config/env untuk API URLs dan service endpoints
   - WebSearch known security issues untuk integrasi yang ditemukan (misal: `"stripe API security best practices"`, `"S3 bucket misconfiguration"`)
   - Cek apakah SDK/client library untuk integrasi tersebut up-to-date
   → Jika tidak ada third-party integration: skip step ini

## Fase 3 — Dependency Audit
9. **Scan dependency vulnerabilities**:
   - Python: `uv run pip-audit` atau `uv run safety check` (jika tersedia)
   - Node.js: `pnpm audit` atau `npm audit`
   - PHP: `composer audit`
   → Catat semua vulnerability yang ditemukan (severity, package, versi)
   → Cross-reference dengan CVE yang ditemukan di Fase 2 step 6
   → Jika command tidak tersedia: skip, catat bahwa dependency audit tidak bisa dijalankan

10. **Cek dependency yang outdated**:
    - Python: `uv run pip list --outdated` (jika tersedia)
    - Node.js: `pnpm outdated`
    - PHP: `composer outdated --direct`
    → Fokus pada package yang memiliki security patches (dari CVE lookup di Fase 2)
    → Skip package yang outdated tapi tidak ada known vulnerability

11. **Cek license compliance**:
    - Grep dependency files untuk GPL/AGPL packages di project proprietary
    → Flag jika ditemukan: GPL/AGPL TIDAK BOLEH dipakai di project proprietary

## Fase 4 — Static Security Analysis
12. **Hardcoded secrets scan**:
   - Grep codebase untuk pattern: API keys, passwords, tokens, secrets
   - Pattern yang dicari:
     - `password\s*=\s*["']` (hardcoded password)
     - `(api_key|apikey|api-key|secret|token)\s*[:=]\s*["'][^"']+["']` (hardcoded secrets)
     - `(BEGIN RSA|BEGIN PRIVATE|BEGIN CERTIFICATE)` (embedded certificates)
     - Base64 strings yang panjang (>40 karakter) di source code
   - Cek `.env` files yang mungkin ter-commit (BUKAN di .gitignore)
   → Abaikan: test fixtures, example configs, documentation

13. **OWASP Top 10 scan** (prioritaskan endpoint berisiko tinggi dari attack surface mapping di Fase 2 step 7):

   **A. Injection (SQL, Command, Template)**:
   - Grep raw SQL queries tanpa parameterized/prepared statements
   - Grep `os.system()`, `subprocess.call()` dengan string concatenation (Python)
   - Grep `exec()`, `shell_exec()`, `system()` dengan user input (PHP)
   - Grep template injection: `|safe`, `{!! !!}`, `dangerouslySetInnerHTML`

   **B. Broken Authentication**:
   - Cek password hashing: apakah pakai bcrypt/argon2 (bukan MD5/SHA1)
   - Cek session management: httpOnly cookies, secure flag, SameSite
   - Cek token expiry: JWT/session memiliki TTL yang wajar
   - Cek rate limiting pada login/register/reset-password endpoints

   **C. Sensitive Data Exposure**:
   - Cek apakah sensitive fields (password, token, secret) ter-serialize di API response
   - Cek logging: apakah password/token ter-log
   - Cek error responses: apakah stack traces ter-expose ke client di production

   **D. Broken Access Control**:
   - Cek endpoint yang tidak memiliki authentication check
   - Cek IDOR: apakah object access divalidasi (user hanya bisa akses datanya sendiri)
   - Cek permission/role check pada operasi sensitif (delete, update, admin actions)

   **E. Security Misconfiguration**:
   - Cek CORS settings: apakah terlalu permissive (`*`)
   - Cek DEBUG mode: pastikan tidak aktif di production config
   - Cek default credentials di config files
   - Cek security headers: CSP, X-Frame-Options, X-Content-Type-Options

   **F. XSS (Cross-Site Scripting)**:
   - Grep rendering user input tanpa escaping
   - Cek form inputs: apakah di-sanitize sebelum simpan dan sebelum render
   - Cek URL parameters yang di-render langsung

   **G. CSRF**:
   - Cek apakah mutation endpoints (POST/PUT/DELETE) memiliki CSRF protection
   - Django: `{% csrf_token %}` di forms, `@csrf_protect`
   - Laravel: `@csrf` di forms, `VerifyCsrfToken` middleware
   - Next.js: CSRF token di API routes yang menerima mutations

14. **Framework-specific checks**:
    - **Django**: `DEBUG = True` di production, `ALLOWED_HOSTS = ['*']`, missing `SecurityMiddleware`, `SECRET_KEY` hardcoded
    - **Laravel**: `APP_DEBUG=true` di production, missing `VerifyCsrfToken`, overly permissive `$fillable`/`$guarded`
    - **Next.js**: secrets di `NEXT_PUBLIC_*`, missing `server-only` pada files yang akses secrets, exposed source maps

## Fase 5 — Laporan
15. Susun laporan security audit dengan format:

```
## Security Audit Report

### Scope
[file/modul/codebase yang di-audit]

### Stack & Versions
[framework@version, library kritis@version — dari Fase 2]

### Ringkasan
- Critical: X issue(s)
- High: X issue(s)
- Medium: X issue(s)
- Low: X issue(s)

### Known CVEs Affecting This Project
[tabel: CVE ID | package@version | severity | deskripsi singkat | status (patched/unpatched)]
→ Dari hasil CVE lookup di Fase 2. Jika tidak ada: tulis "Tidak ditemukan CVE yang relevan"

### Attack Surface
- Total endpoints: X (Y public, Z protected)
- High-risk entry points: [list dari Fase 2 step 7]
- Third-party integrations: [list dari Fase 2 step 8]

### Findings

#### [CRITICAL/HIGH/MEDIUM/LOW] — Judul Issue
- **Lokasi**: file:line
- **Deskripsi**: apa masalahnya
- **Dampak**: apa yang bisa terjadi jika dieksploitasi
- **Rekomendasi**: cara memperbaiki
- **Referensi**: OWASP/CWE/CVE reference (jika ada)

### Dependency Vulnerabilities
[tabel: package | version | severity | advisory]

### Rekomendasi Prioritas
1. [Fix critical issues terlebih dahulu — terutama known CVEs yang unpatched]
2. [Lalu high, medium, low]
3. [Update dependencies dengan known security patches]
```

16. **Jika ditemukan CRITICAL issues**: tampilkan peringatan di awal laporan dan rekomendasikan fix segera
17. Tanyakan ke user via `AskUserQuestion`: "Apakah ingin saya langsung memperbaiki issues yang ditemukan?"
    → Jika ya: perbaiki mulai dari CRITICAL, commit dengan format `fix(security): <deskripsi>`
    → Jika tidak: selesai, laporan sudah diberikan
