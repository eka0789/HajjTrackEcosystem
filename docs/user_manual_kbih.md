# Panduan Pengguna — Admin KBIH (Command Center)

Manual operasional untuk staf KBIH/Travel menggunakan **LogisHajj Command Center** (`apps/web-admin`). Ditujukan untuk pengguna non-teknis (petugas KBIH).

> Akses: browser modern (Chrome/Edge/Safari). Login dengan akun yang diberikan admin sistem HajjTrack.

---

## 1. Login & Persiapan

1. Buka URL Command Center (contoh: `https://admin.hajjtrack.id`).
2. Klik **Login**, masukkan email + password akun KBIH.
3. Setelah login, Anda diarahkan ke **Dashboard**.

> Hanya akun dengan role `kbih_admin`/`petugas` yang dapat masuk. Hubungi super_admin bila akun belum terdaftar.

## 2. Dashboard

Dashboard menampilkan ringkasan rombongan Anda:
- **Jumlah jamaah** aktif & total.
- **Incident aktif** (hilang/sakit/panic) — perlu segera ditindaklanjuti.
- **Device offline** — gelang yang belum heartbeat.
- **Peta real-time** (MapPreview) posisi rombongan/jamaah.
- **Auto-refresh** toggle untuk update otomatis.

## 3. Manajemen Jamaah

Menu **Jamaah**:
- **Daftar jamaah:** list seluruh jamaah dalam tenant Anda.
- **Detail jamaah:** klik baris → profil, status perjalanan, device, riwayat incident.
- Pencarian & filter (nama, nomor porsi, status device).

## 4. Penanganan Incident (Penting)

Saat ada sinyal **Panic/Hilang/Sakit**:
1. Notifikasi muncul di dashboard (incident aktif).
2. Buka menu **Incidents** → pilih incident.
3. Lihat lokasi terakhir di peta + informasi jamaah.
4. Ubah status:
   - `open` → `in_progress` (saat petugas diturunkan).
   - `in_progress` → `resolved` (jamaah ditemukan/aman) atau `false_alarm` (tidak valid).
5. Catat `handled_by` (otomatis sesuai login) dan catatan resolusi.

> Lihat [`field_operational_sop.md`](./field_operational_sop.md) untuk SOP penanganan di lapangan.

## 5. Broadcast & Update Rombongan

Menu **Broadcast**:
- Kirim pengumuman ke seluruh jamaah rombongan (via mobile app).
- Contoh: "Kumpul di Hotel Mina pukul 16.00".

Menu **Travel Updates**: catat update perjalanan (keberangkatan, lokasi bus).

## 6. Monitoring Device IoT

- Cek **baterai gelang** dan **status device** (aktif/offline/lost).
- Banyak device offline = indikasi masalah gateway/bus (bukan perangkat) — lihat [`observability_logging.md`](./observability_logging.md) runbook.

## 7. Tips & Troubleshooting

| Gejala | Solusi |
|---|---|
| Data tidak update | Aktifkan Auto-refresh / refresh halaman |
| Tidak bisa lihat jamaah | Pastikan login akun tenant yang benar |
| Peta blank | Izinkan lokasi/cek koneksi internet |
| Incident tidak muncul | Cek filter status (mungkin ter-hidden) |

## 8. Privasi & Etika

- Data jamaah sensitif (NIK, lokasi, kesehatan) — hanya untuk operasional haji.
- Jangan share screenshot data ke publik. Lihat [`data_privacy_security.md`](./data_privacy_security.md).
- Akses dicatat (audit log).

## 9. Bantuan

Hubungi tim teknis HajjTrack bila:
- Tidak bisa login.
- Akun butuh role berbeda.
- Incident tidak bisa di-resolve (bug).

Glosarium istilah di [`glossary.md`](./glossary.md).
