# Database Schema — HajjTrack Ecosystem

Dokumentasi skema database HajjTrack (PostgreSQL via Supabase). Skema bersifat **multi-tenant**: setiap baris data operasional melekat pada `tenant_id` (KBIH/Travel) untuk isolasi antar organisasi.

> Sumber kebenaran:
> - `packages/database/schema.sql`, `schema_part2.sql`, `schema_part3.sql` (skema referensi)
> - `packages/database/seed.sql` (data demo)
> - `supabase/migrations/20260627120000_initial_schema.sql` (migrasi resmi)

---

## 1. Konvensi

- Primary key: `UUID DEFAULT uuid_generate_v4()`.
- Timestamp: `TIMESTAMPTZ DEFAULT NOW()`.
- Multi-tenant: kolom `tenant_id` pada tabel operasional.
- Soft-relasi ke Supabase Auth: `users.id REFERENCES auth.users(id)`.
- Naming: `snake_case`, jamak untuk tabel relasi (`checklist_items`).

## 2. ENUM Types

| Enum | Nilai |
|---|---|
| `tenant_jenis` | `kbih`, `travel_umrah`, `syarikah`, `petugas` |
| `user_role` | `jamaah`, `keluarga`, `kbih_admin`, `petugas`, `super_admin` |
| `ibadah_jenis` | `haji`, `umrah`, `haji_plus` |
| `perjalanan_status` | `persiapan`, `siap_berangkat`, `dalam_perjalanan`, `pulang` |
| `device_status` | `aktif`, `offline`, `lost`, `tidak_aktif` |
| `incident_jenis` | `hilang`, `sakit`, `kecelakaan`, `panic`, `panas_ekstrem`, `lainnya` |
| `incident_status` | `open`, `in_progress`, `resolved`, `false_alarm` |

> Catatan: `schema.sql` memakai `CREATE TYPE` (enum asli), sedangkan `migrations/...initial_schema.sql` memakai `VARCHAR + CHECK`. Keduanya ekuivalen secara nilai. Pilih salah satu konsisten saat setup.

---

## 3. Daftar Tabel

### 3.1 `tenants` (Organisasi / KBIH / Travel)
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | - |
| nama | VARCHAR(255) | Nama organisasi |
| slug | VARCHAR(100) UNIQUE | Identifier URL |
| jenis | tenant_jenis | Tipe organisasi |
| izin_nomor | VARCHAR(100) | No. izin KBIH/PPIU |
| subscription_plan | VARCHAR(50) | free/basic/pro/enterprise (di migrasi) |
| is_verified | BOOLEAN | Status verifikasi |
| settings | JSONB | Konfigurasi per-tenant |

### 3.2 `users` (Ekstensi Supabase Auth)
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK → auth.users | Akun login |
| tenant_id | UUID → tenants | Organisasi |
| email | VARCHAR UNIQUE | - |
| full_name | VARCHAR(255) | - |
| phone | VARCHAR(20) | - |
| role | user_role | Peran sistem |
| avatar_url | TEXT | - |
| is_active | BOOLEAN | - |
| last_login_at | TIMESTAMPTZ | - |

### 3.3 `jamaah_profiles`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | - |
| user_id | UUID → users | Akun jamaah |
| tenant_id | UUID → tenants | - |
| nik | VARCHAR(16) UNIQUE | ⚠️ data sensitif |
| nomor_porsi | VARCHAR(20) | No. porsi haji |
| tahun_estimasi | INTEGER | - |
| jenis_ibadah | ibadah_jenis | - |
| provinsi | VARCHAR(100) | - |

### 3.4 `checklist_items` & `jamaah_checklist`
- `checklist_items`: master item checklist persiapan.
- `jamaah_checklist`: progress per jamaah (relasi `jamaah_id` + `item_id`, status, completed_at).

### 3.5 `manasik_modules` & `manasik_progress`
- `manasik_modules`: master modul edukasi manasik.
- `manasik_progress`: penyelesaian modul per jamaah.

### 3.6 `documents`
Dokumen jamaah (paspor, visa, vaksin). Meta + path storage.

### 3.7 `travel_updates`
Kabar/pengumuman rombongan (jadwal, lokasi, darurat, ibadah) — dikelola via web-admin `/admin/updates`, dikonsumsi `GET /api/v1/jamaah/updates` di mobile.

| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | - |
| jamaah_id | UUID? → jamaah_profiles | Target spesifik; NULL = tenant-wide |
| tenant_id | UUID → tenants | Isolasi tenant (wajib) |
| posted_by | UUID → users | Admin yang menerbitkan |
| jenis | CHECK | `kabar`/`lokasi`/`jadwal`/`darurat`/`ibadah` |
| judul | VARCHAR(255) NOT NULL | - |
| konten | TEXT | Isi pengumuman |
| lokasi_nama | VARCHAR(255)? | - |
| foto_urls | TEXT[]? | - |
| is_public | BOOLEAN | True = tampil ke seluruh jamaah tenant |
| created_at | TIMESTAMPTZ | - |

RLS (migration `20260924000001_secure_travel_updates.sql`): SELECT tenant-scoped — public hanya untuk tenant yang sama; INSERT/UPDATE/DELETE hanya `kbih_admin`/`petugas`/`super_admin` pada tenant-nya. Policy `is_public` global lama (bocor lintas tenant) dihapus. Index: `(tenant_id, created_at DESC)`, `(jamaah_id, created_at DESC)`.

### 3.8 `armada`
Data kendaraan/bus rombongan (terkait tracking gateway).

### 3.9 `iot_devices`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | - |
| jamaah_id | UUID → jamaah_profiles | Pemilik gelang |
| tenant_id | UUID → tenants | - |
| device_code | VARCHAR | Hardware ID |
| status | device_status | aktif/offline/lost |
| last_seen_at | TIMESTAMPTZ | Heartbeat terakhir |
| battery_pct | INTEGER | Baterai |

### 3.10 `incidents`
| Kolom | Tipe | Keterangan |
|---|---|---|
| id | UUID PK | - |
| jamaah_id | UUID → jamaah_profiles | - |
| tenant_id | UUID → tenants | - |
| jenis | incident_jenis | Tipe insiden |
| status | incident_status | Alur resolusi |
| lat/lng | DOUBLE | Lokasi insiden |
| handled_by | UUID → users | Petugas penangani |
| resolved_at | TIMESTAMPTZ | - |

---

## 4. Relasi Utama (ERD ringkas)

```
tenants 1───∗ users 1───1 jamaah_profiles
   │              │            │
   │              │            ├──∗ jamaah_checklist ───∗ checklist_items
   │              │            ├──∗ manasik_progress ───∗ manasik_modules
   │              │            ├──∗ documents
   │              │            ├──∗ iot_devices
   │              │            └──∗ incidents ─── users (handled_by)
   └──∗ travel_updates
   └──∗ armada
```

## 5. Row Level Security (RLS) — ⚠️ STATUS

> **Kritis:** Review 2026-07-14 menemukan ada policy **"Allow All Public"** yang masih aktif. Lihat Fase 1b di [`production_readiness_checklist.md`](./production_readiness_checklist.md).

**Target policy per tabel (contoh):**
```sql
ALTER TABLE jamaah_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON jamaah_profiles FOR SELECT
  USING (tenant_id = (auth.jwt() ->> 'tenant_id')::uuid);

CREATE POLICY "jamaah_self_select"
  ON jamaah_profiles FOR SELECT
  USING (user_id = auth.uid());
```

Prinsip:
- `jamaah` hanya akses baris `user_id = auth.uid()`.
- `kbih_admin`/`petugas` akses baris `tenant_id` cocok dengan JWT.
- `super_admin` bypass (via service_role, **hanya** di backend terpercaya).

## 6. Setup & Seed

1. Jalankan schema di SQL Editor Supabase:
   `schema.sql` → `schema_part2.sql` → `schema_part3.sql`.
2. Jalankan `seed.sql` untuk data demo (tenant, jamaah, modul).
3. Atau jalankan migration: `supabase/migrations/20260627120000_initial_schema.sql`.

Detail setup lihat [`development_setup.md`](./development_setup.md) §3.

## 7. Migrasi & Perubahan Skema

- Konvensi penamaan file: `YYYYMMDDHHMMSS_deskripsi.sql` di `supabase/migrations/`.
- Setiap migrasi idempoten (`CREATE TABLE IF NOT EXISTS`).
- Perubahan skema harus melalui PR + reviewer; update dokumen ini bersamaan.

## 8. Data Sensitif & Retensi

Kolom sensitif: `nik`, lokasi presisi (`lat/lng`), data medis (jika ditambahkan). Kebijakan retensi & enkripsi mengikuti [`data_privacy_security.md`](./data_privacy_security.md) dan UU PDP.
