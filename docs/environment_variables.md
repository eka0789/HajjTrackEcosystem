# Environment Variables Reference

Daftar lengkap environment variables per service, sifatnya (secret / public), dan sumbernya. Dokumen ini melengkapi temuan **Fase 0 — Secret Leak** di `implementation_plan.md`.

> ⚠️ **Aturan mutlak:** file `.env` **TIDAK BOLEH** di-commit ke Git. Hanya `.env.example` (nilai placeholder) yang boleh di repo.

---

## 1. Status Saat Ini (per 2026-08-28)

| File | Di-track Git? | Berisi secret? |
|---|---|---|
| `services/api-gateway/.env` | ❌ Tidak | ✅ `service_role` (hanya lokal) |
| `services/iot-bridge/.env` | ❌ Tidak | ✅ `service_role` (hanya lokal) |
| `apps/web-admin/.env` | ❌ Tidak | ⚠️ `anon` (publik, tapi jangan di-commit) |
| `services/iot-bridge/.env.example` | ✅ Ada | placeholder |
| `services/api-gateway/.env.example` | ✅ Ada | placeholder |
| `apps/web-admin/.env.example` | ✅ Ada | placeholder |

Aksi: lihat Fase 0 di [`production_readiness_checklist.md`](./production_readiness_checklist.md).

---

## 2. `apps/web-admin/.env`

| Var | Wajib | Sifat | Contoh | Catatan |
|---|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | public | `https://xxx.supabase.co` | Diekspos ke browser (prefix `NEXT_PUBLIC_`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | public | `eyJ...` | Anon key, aman diekspos **selama RLS aktif & ketat** |
| `SUPABASE_SERVICE_ROLE_KEY` | opsional | 🔒 secret | `eyJ...` | **Hanya** untuk Server Actions admin; jangan pernah ke browser |

Template `.env.example`:
```
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
# Optional, only if Server Actions need admin bypass:
# SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

---

## 3. `services/api-gateway/.env`

| Var | Wajib | Sifat | Contoh | Catatan |
|---|---|---|---|---|
| `SUPABASE_URL` | ✅ | internal | `https://xxx.supabase.co` | - |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | 🔒 secret | `eyJ...` | Full admin, bypass RLS. Target: ganti dengan anon+JWT user bila memungkinkan |
| `ALLOWED_ORIGINS` | opsional | internal | `http://localhost:3000,http://localhost:8000` | Origin CORS, pisahkan dengan koma |
| `MQTT_BROKER` | opsional | internal | `localhost` | Broker MQTT untuk publish panic event |
| `MQTT_PORT` | opsional | internal | `8883` | Default TLS (8883); `1883` untuk broker lokal tanpa TLS |
| `MQTT_USERNAME` | opsional | 🔒 secret | `hajj` | Target: wajib di produksi |
| `MQTT_PASSWORD` | opsional | 🔒 secret | `***` | Target: wajib di produksi |
| `MQTT_USE_TLS` | opsional | internal | `true` | `false` hanya untuk broker lokal tanpa TLS (dev) |
| `MQTT_TOPIC_PANIC` | opsional | internal | `hajjtrack/iot/panic` | Topik MQTT untuk event panic |

Template `.env.example`:
```
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
ALLOWED_ORIGINS="http://localhost:3000,http://localhost:8000"
MQTT_BROKER="localhost"
MQTT_PORT="8883"
MQTT_USERNAME=""
MQTT_PASSWORD=""
MQTT_USE_TLS="true"
MQTT_TOPIC_PANIC="hajjtrack/iot/panic"
```

---

## 4. `services/iot-bridge/.env`

| Var | Wajib | Sifat | Contoh | Catatan |
|---|---|---|---|---|
| `SUPABASE_URL` | ✅ | internal | `https://xxx.supabase.co` | - |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | 🔒 secret | `eyJ...` | Untuk insert telemetry/panic |
| `MQTT_BROKER` | ✅ | internal | `localhost` | Mosquitto |
| `MQTT_PORT` | ✅ | internal | `1883` | - |
| `MQTT_USERNAME` | opsional | 🔒 secret | `hajj` | Target: wajib di produksi |
| `MQTT_PASSWORD` | opsional | 🔒 secret | `***` | Target: wajib di produksi |
| `MQTT_USE_TLS` | opsional | internal | `false` | `true` di produksi |
| `IOT_API_KEY` | ✅ | 🔒 secret | `random-string` | API key device → iot-bridge |

Template (sudah ada `services/iot-bridge/.env.example`):
```
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
MQTT_BROKER="localhost"
MQTT_PORT="1883"
MQTT_USE_TLS="false"
IOT_API_KEY="ganti-dengan-random-string"
```

---

## 5. `apps/mobile` (Flutter)

Mobile app memanggil `api-gateway` & Supabase. Konfigurasi via kode (tidak pakai `.env` native saat ini). Target: gunakan `--dart-define` atau `flutter_dotenv`.

```bash
flutter run \
  --dart-define=API_BASE_URL=http://10.0.2.2:8001 \
  --dart-define=SUPABASE_URL=https://xxx.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=eyJ...
```

| Var | Sifat | Catatan |
|---|---|---|
| `API_BASE_URL` | public | Base URL api-gateway |
| `SUPABASE_URL` | public | - |
| `SUPABASE_ANON_KEY` | public | Anon only |

---

## 6. `.gitignore` yang Disarankan (root)

```
# Env files — JANGAN commit
.env
.env.*
!.env.example

# Python
__pycache__/
*.pyc
.venv/

# Node
node_modules/
.next/

# Flutter
.dart_tool/
build/

# OS
.DS_Store
Thumbs.db
```

> Catatan: pola `.env*` di-reject kecuali `.env.example` (dengan `!.env.example`).

## 7. Manajemen Secret di Produksi

- **Vercel** (web-admin): Project Settings → Environment Variables.
- **VPS / Docker** (api-gateway, iot-bridge): file `.env` di server (chmod 600) atau secrets manager.
- **Supabase**: rotasi key via dashboard bila terindikasi bocor.
- Jangan simpan secret di CI sebagai plain text — gunakan GitHub Actions Secrets.

## 8. Rotasi Secret

Jika secret terbocor (seperti temuan Fase 0):
1. Dashboard Supabase → Settings → API → **Reset** key.
2. Update semua environment yang memakai key lama.
3. Hapus key lama dari Git history (`git filter-repo`).
4. Catat insiden di changelog/ops log.
