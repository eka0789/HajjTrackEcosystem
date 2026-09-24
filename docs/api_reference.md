# API Reference — HajjTrack Ecosystem

Katalog endpoint untuk dua service backend: **API Gateway** (logika bisnis utama, port 8001) dan **IoT Bridge** (layer perangkat, port 8000). Kedua service menggunakan FastAPI dengan interaktif docs tersedia di `/docs` saat runtime.

> ⚠️ Status: **banyak endpoint belum diproteksi autentikasi** — lihat Fase 1 di [`production_readiness_checklist.md`](./production_readiness_checklist.md). Gunakan tabel ini sebagai *target* API, bukan jaminan keamanan saat ini.

---

## 1. Konvensi Umum

- Base URL (lokal): `http://localhost:8001` (api-gateway), `http://localhost:8000` (iot-bridge)
- Format: JSON
- Prefix gateway: `/api/v1/{module}`
- Autentikasi (target): `Authorization: Bearer <supabase_access_token>`
- Response error standar: `{ "detail": "..." }` (FastAPI default)

---

## 2. API Gateway (`services/api-gateway`)

### 2.1 Root & Health
| Method | Path | Auth | Deskripsi |
|---|---|---|---|
| GET | `/` | - | Info service |
| GET | `/health` | - | Health check sederhana |

### 2.2 Auth (`/api/v1/auth`)
| Method | Path | Deskripsi |
|---|---|---|
| POST | `/register` | Registrasi user baru (email, password, role, tenant) |
| POST | `/login` | Login, return Supabase access/refresh token |

### 2.3 Jamaah (`/api/v1/jamaah`) — role: `jamaah`
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/dashboard` | Ringkasan status jamaah (checklist progress, jadwal) |
| GET | `/checklist` | Daftar item checklist persiapan haji |
| PATCH | `/checklist/{item_id}` | Toggle/update status item checklist |
| GET | `/manasik` | Daftar modul edukasi manasik |
| POST | `/manasik/{module_id}/complete` | Tandai modul manasik selesai |
| GET | `/documents` | Daftar dokumen jamaah |
| POST | `/documents` | Upload meta dokumen |
| GET | `/updates` | Kabar/pengumuman jamaah — DB-backed dari `travel_updates` (filter tenant + visibility: targeted ke user ATAU public tenant-wide; order `created_at` desc, limit 100; envelope `{success, data}`) |
| POST | `/updates` | *(Tidak aktif di gateway)* — kelola lewat web-admin `/admin/updates` (server action `travel-update.ts`) |

### 2.4 KBIH Admin (`/api/v1/kbih`) — role: `kbih_admin`
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/dashboard` | Metrik rombongan (jumlah jamaah, incident aktif) |
| GET | `/jamaah` | List jamaah dalam tenant |
| GET | `/jamaah/{jamaah_id}` | Detail profil jamaah |
| GET | `/incidents` | List incident (filter status) |
| POST | `/broadcast` | Kirim broadcast ke rombongan |

### 2.5 IoT (gateway proxy) (`/api/v1/iot`)
| Method | Path | Deskripsi |
|---|---|---|
| POST | `/panic` | Terima sinyal panic dari mobile app (proxy ke iot-bridge) |

---

## 3. IoT Bridge (`services/iot-bridge`)

### 3.1 Root & Health
| Method | Path | Deskripsi |
|---|---|---|
| GET | `/` | Info service |
| GET | `/health` | Health check (target: cek MQTT + DB) |

### 3.2 Device Ingestion
| Method | Path | Deskripsi |
|---|---|---|
| POST | `/api/v1/iot/panic` | Ingest sinyal panic dari gelang/HP → publish MQTT + insert DB |
| POST | `/api/v1/iot/telemetry` | Ingest telemetry (lokasi, baterai, vital) → MQTT + DB |

**Contoh payload `/telemetry` (target):**
```json
{
  "device_id": "uuid-gelang",
  "jamaah_id": "uuid-jamaah",
  "lat": 21.4225,
  "lng": 39.8262,
  "battery_pct": 82,
  "ts": "2026-07-20T08:00:00Z"
}
```
**Contoh payload `/panic`:**
```json
{
  "device_id": "uuid-gelang",
  "jamaah_id": "uuid-jamaah",
  "lat": 21.4225,
  "lng": 39.8262,
  "jenis": "panic",
  "ts": "2026-07-20T08:00:00Z"
}
```

---

## 4. Topik MQTT

IoT Bridge mempublish pesan ke broker MQTT (Mosquitto). Topik (konvensi):

| Topic | Direction | Payload |
|---|---|---|
| `hajjtrack/telemetry/{device_id}` | device → bridge | JSON telemetry |
| `hajjtrack/panic/{device_id}` | device → bridge | JSON panic |
| `hajjtrack/command/{device_id}` | bridge → device | perintah (reboot, ping) |

Lihat [`Penjelasan_Infrastruktur_IoT.md`](./Penjelasan_Infrastruktur_IoT.md) untuk diagram alur.

---

## 5. Autentikasi & Autorisasi (Target)

| Role | Akses |
|---|---|
| `jamaah` | `/jamaah/*` (data diri sendiri) |
| `keluarga` | read-only jamaah terkait |
| `kbih_admin` | `/kbih/*` (data tenant-nya) |
| `petugas` | operasional lapangan |
| `super_admin` | lintas tenant |

Setiap request membawa JWT Supabase; backend memverifikasi via Supabase client dan mengambil `tenant_id` + `role` dari claim.

---

## 6. Error Codes

| HTTP | Arti |
|---|---|
| 400 | Payload tidak valid |
| 401 | Token hilang/expired |
| 403 | Role tidak diizinkan / lintas tenant |
| 404 | Resource tidak ditemukan |
| 409 | Konflik (duplicate, state tidak valid) |
| 422 | Validasi Pydantic gagal |
| 429 | Rate limit tercapai (target) |
| 500 | Error server |

---

## 7. Catatan Pengembangan
- Endpoint detail (request/response schema lengkap) lihat `/docs` (Swagger UI) saat service berjalan.
- Setelah perubahan router, update tabel §2 & §3 di dokumen ini.
- Untuk env & port, lihat [`environment_variables.md`](./environment_variables.md).
