---
name: security-auth-checklist
description: Load skill ini saat task menyangkut authentication, authorization, login, register, logout, MFA, OTP, JWT, token, password, session, OAuth, SSO, forgot password, reset password, atau review keamanan endpoint. Wajib diload sebelum implementasi apapun yang berhubungan dengan user access dan identity.
---

# Security Auth Checklist

Sebelum dan selama implementasi fitur auth, pastikan semua poin berikut diikuti.

## Password

- [ ] Password di-hash dengan `bcrypt` atau `argon2` — JANGAN MD5/SHA1
- [ ] Minimum panjang password: 8 karakter
- [ ] Jangan tampilkan password di log atau error message
- [ ] Reset password token harus expire (max 1 jam)
- [ ] Reset password token harus single-use (hapus setelah dipakai)

**Django:**
```python
# Gunakan built-in password hashers
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
]
```

**Laravel:**
```php
// Gunakan Hash facade — otomatis bcrypt
$password = Hash::make($request->password);
```

## Session & Token

- [ ] JWT secret key harus kuat (min 256-bit random)
- [ ] JWT access token expire: max 15 menit
- [ ] JWT refresh token expire: max 7 hari
- [ ] Simpan refresh token di httpOnly cookie, bukan localStorage
- [ ] Invalidate semua token saat user logout
- [ ] Gunakan HTTPS untuk semua endpoint auth

## Multi-Factor Authentication (MFA)

- [ ] Gunakan TOTP (Time-based One-Time Password) — Google Authenticator compatible
- [ ] Backup codes: generate 8-10 kode sekali pakai
- [ ] Rate limit OTP attempt: max 5x dalam 15 menit
- [ ] MFA recovery harus lewat email terverifikasi

**Library yang direkomendasikan:**
- Django: `django-otp` atau `pyotp`
- Laravel: `laravel-otp` atau `pragmarx/google2fa`

## Brute Force Protection & Rate Limiting

- [ ] Rate limiting pada endpoint login: max 5 attempt per 15 menit per IP
- [ ] Lockout account setelah 10 gagal login
- [ ] Tampilkan pesan error yang generic: "Email atau password salah"
- [ ] JANGAN tampilkan apakah email terdaftar atau tidak

### API Rate Limiting (Semua Endpoint)
- [ ] Rate limit API publik: max 60 requests/menit per IP
- [ ] Rate limit API authenticated: max 120 requests/menit per user
- [ ] Rate limit upload endpoint: sesuaikan dengan max file size
- [ ] Return header `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`
- [ ] Return `429 Too Many Requests` jika limit tercapai

**Django:**
```python
# Django REST Framework throttling
REST_FRAMEWORK = {
    'DEFAULT_THROTTLE_CLASSES': [
        'rest_framework.throttling.AnonRateThrottle',
        'rest_framework.throttling.UserRateThrottle',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon': '60/min',
        'user': '120/min',
    }
}
```

**Laravel:**
```php
// routes/api.php — gunakan throttle middleware
Route::middleware(['auth:sanctum', 'throttle:120,1'])->group(function () {
    Route::apiResource('orders', OrderController::class);
});

// Rate limit kustom di AppServiceProvider
RateLimiter::for('uploads', function (Request $request) {
    return Limit::perMinute(10)->by($request->user()?->id ?: $request->ip());
});
```

**Next.js:**
```tsx
// Untuk production, gunakan library seperti `@upstash/ratelimit` dengan Redis
```

**Django:**
```python
# Gunakan django-axes untuk rate limiting
AXES_FAILURE_LIMIT = 5
AXES_COOLOFF_TIME = 0.25  # 15 menit
```

**Laravel:**
```php
// Gunakan throttle middleware bawaan
Route::post('/login', [AuthController::class, 'login'])
    ->middleware('throttle:5,15');
```

## CSRF & XSS

- [ ] CSRF token aktif untuk semua form POST/PUT/DELETE
- [ ] API endpoint: gunakan SameSite cookie atau CORS yang ketat
- [ ] Selalu escape output di template
- [ ] Content Security Policy header terpasang

## Authorization

- [ ] Setiap endpoint harus cek: apakah user punya akses?
- [ ] Gunakan object-level permission (user hanya akses data miliknya)
- [ ] Admin endpoint harus cek role/permission secara eksplisit
- [ ] Jangan rely hanya pada URL tersembunyi untuk security
- [ ] Django: gunakan `@login_required_403` dan `@permission_required_or_superuser` — inline check DILARANG
- [ ] Template permission check: `{% if perms.app_label.codename %}` — hardcoded role DILARANG

## Database & ORM

- [ ] Gunakan ORM **SAJA** — raw SQL DILARANG tanpa parameterisasi
- [ ] Input validation di Form/Serializer — JANGAN di View
- [ ] Output encoding untuk API responses

## Logging & Monitoring

- [ ] Log semua login attempt (berhasil dan gagal)
- [ ] Log perubahan password dan email
- [ ] Log akses admin
- [ ] JANGAN log password atau token di log
- [ ] Alert jika ada login dari IP/lokasi baru
