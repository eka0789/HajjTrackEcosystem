# Development Setup Guide

Panduan onboarding bagi developer baru untuk menjalankan seluruh layanan HajjTrack Ecosystem secara lokal. Monorepo ini terdiri dari 4 komponen yang dapat dijalankan terpisah atau bersamaan.

> Prinsip: setiap developer harus dapat menjalankan **minimal 1 komponen** dalam waktu < 15 menit sejak clone.

---

## 1. Prasyarat Sistem

| Tools | Versi Minimum | Catatan |
|---|---|---|
| Node.js | 18.17+ | Untuk `apps/web-admin` (Next.js 14) |
| npm / pnpm | npm 9+ | `package.json` menggunakan npm |
| Flutter SDK | 3.11+ (Dart 3.11+) | Untuk `apps/mobile` |
| Python | 3.11+ | Untuk `services/api-gateway` & `services/iot-bridge` |
| PostgreSQL | 15+ | Via Supabase (cloud) atau local |
| Git | 2.30+ | - |
| MQTT Broker | Mosquitto 2.x | Opsional untuk pengujian IoT lokal |

### 1.1 Verifikasi Instalasi
```bash
node -v        # v18.17+
flutter --version
python --version   # 3.11+
git --version
```

---

## 2. Clone & Struktur Repo
```bash
git clone <repo-url> HajjTrackEcosystem
cd HajjTrackEcosystem
```
Struktur monorepo:
```
apps/mobile          # Flutter (jamaah)
apps/web-admin       # Next.js 14 (Command Center)
services/api-gateway # FastAPI (logic bisnis utama)
services/iot-bridge  # FastAPI + MQTT (IoT layer)
packages/database    # SQL schema & seed (Supabase)
packages/shared      # Tipe/data shared (placeholder)
supabase/migrations  # Migrasi DB
```

---

## 3. Setup Database (Supabase)

### 3.1 Buat Project Supabase
1. Daftar / login di https://supabase.com.
2. Buat project baru, pilih region terdekat (Southeast Asia).
3. Tunggu provisioning selesai (~2 menit).

### 3.2 Jalankan Schema & Seed
1. Buka **SQL Editor** di dashboard Supabase.
2. Jalankan berurutan:
   - `packages/database/schema.sql`
   - `packages/database/schema_part2.sql`
   - `packages/database/schema_part3.sql`
   - `packages/database/seed.sql` (data dummy untuk demo)
   
   *Atau* gunakan migration resmi: `supabase/migrations/20260627120000_initial_schema.sql`.

### 3.3 Ambil Kredensial API
Di **Project Settings → API**, catat:
- `Project URL`
- `anon public key`
- `service_role key` ⚠️ **JANGAN** di-commit ke Git (lihat [`environment_variables.md`](./environment_variables.md) & Fase 0 di `implementation_plan.md`).

---

## 4. Menjalankan Web Admin (Command Center)
```bash
cd apps/web-admin
npm install
cp .env.example .env   # bila belum ada, buat manual (lihat §6)
npm run dev
# Akses: http://localhost:3000
```

---

## 5. Menjalankan API Gateway
```bash
cd services/api-gateway
python -m venv .venv
# Aktivasi:
#   Windows (Git Bash): source .venv/Scripts/activate
#   Linux/Mac:          source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8001
# Docs: http://localhost:8001/docs
```

## 6. Menjalankan IoT Bridge
```bash
cd services/iot-bridge
python -m venv .venv
source .venv/Scripts/activate   # atau .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn main:app --reload --port 8000
# Docs: http://localhost:8000/docs
```
Untuk simulasi pesan MQTT: `python test_mqtt.py` (pastikan Mosquitto berjalan).

## 7. Menjalankan Mobile App
```bash
cd apps/mobile
flutter pub get
flutter run        # pilih device/emulator
```

---

## 8. Konfigurasi Environment Variables

Setiap service membutuhkan file `.env`. Daftar lengkap & sifatnya (secret/non-secret) ada di [`environment_variables.md`](./environment_variables.md). Ringkasan minimum:

**`apps/web-admin/.env`**
```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```
**`services/api-gateway/.env`** & **`services/iot-bridge/.env`**
```
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

> ⚠️ **Penting:** `.env` **tidak boleh** di-commit. Pastikan `.gitignore` root memuat pola `.env` (lihat [`production_readiness_checklist.md`](./production_readiness_checklist.md) Fase 0).

---

## 9. Menjalankan Semua Service Sekaligus

Tidak ada orchestrator resmi (no Turborepo/dokcer-compose). Jalankan tiap service di terminal terpisah:

| Terminal | Direktori | Perintah | Port |
|---|---|---|---|
| 1 | `apps/web-admin` | `npm run dev` | 3000 |
| 2 | `services/api-gateway` | `uvicorn main:app --reload --port 8001` | 8001 |
| 3 | `services/iot-bridge` | `uvicorn main:app --reload --port 8000` | 8000 |
| 4 | `apps/mobile` | `flutter run` | - |

Urutan rekomendasi: DB (Supabase) → api-gateway → iot-bridge → web-admin → mobile.

---

## 10. Troubleshooting Umum

| Gejala | Penyebab | Solusi |
|---|---|---|
| Web admin blank / redirect loop | env Supabase kosong | Isi `.env`, restart `npm run dev` |
| `uvicorn: command not found` | venv belum aktif | `source .venv/Scripts/activate` |
| API 401 Unauthorized | service_role salah / RLS | Verifikasi key, cek policy tabel |
| Mobile "connection refused" | api-gateway belum jalan | Jalankan service 8001 dulu |
| `flutter pub get` lambat | mirror pub.dev | Set `PUB_HOSTED_URL` mirror |

---

## 11. Langkah Berikutnya
- Baca [`api_reference.md`](./api_reference.md) untuk memahami endpoint.
- Baca [`database_schema.md`](./database_schema.md) untuk model data.
- Baca [`contributing.md`](./contributing.md) sebelum mulai coding.
