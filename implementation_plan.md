# Rencana Overhaul UI/UX & Sub-Halaman Lengkap (Flutter Mobile App)

Dokumen ini berisi rencana aksi untuk menyempurnakan **UI/UX**, menambahkan seluruh sub-halaman yang belum ada, serta memastikan **semua fungsi dan navigasi** pada aplikasi mobile **HajjTrack** (`apps/mobile`) berjalan 100% interaktif tanpa halaman kosong.

---

## User Review Required

> [!IMPORTANT]
> **Rencana Peningkatan UI/UX & Sub-Halaman Baru:**
> 1. **Daftar Sub-Halaman Baru yang Akan Dibuat:**
>    - **`KabarJamaahScreen`** (`lib/features/dashboard/screens/kabar_jamaah_screen.dart`): Menampilkan pengumuman resmi, jadwal kegiatan, & kabar terkini dari Web Admin KBIH.
>    - **`JadwalHajiScreen`** (`lib/features/dashboard/screens/jadwal_haji_screen.dart`): Detail *Rangkaian Perjalanan Ibadah Haji (RPIH)* harian (Makkah, Madinah, Arafah, Muzdalifah, Mina).
>    - **`ModulDetailScreen`** (`lib/features/manasik/screens/modul_detail_screen.dart`): Teks panduan lengkap manasik, step-by-step ibadah, dan kuis pilihan ganda interaktif per modul.
>    - **`KeluargaScreen`** (`lib/features/profil/screens/keluarga_screen.dart`): Daftar anggota keluarga terhubung & fitur bagikan lokasi live ke keluarga di tanah air.
>    - **`PusatBantuanScreen`** (`lib/features/profil/screens/pusat_bantuan_screen.dart`): FAQ, Layanan Pengaduan, Kontak Hotline Kemenag, dan Syarikah.
> 2. **Peningkatan Interaktivitas Halaman Utama:**
>    - **Checklist:** Menambahkan Tab Filter kategori (*Dokumen, Kesehatan, Perlengkapan, Ibadah*) dan Dialog Modal **"Tambah Item Checklist Pribadi"**.
>    - **Tracker:** Menyempurnakan kontrol peta Leaflet (tombol *Recenter*, indikator sinyal) dan dialog konfirmasi Panic SOS.
>    - **Profil:** Mengaktifkan seluruh tombol menu tanpa ada yang pasif/kosong.

---

## Open Questions

> [!QUESTION]
> 1. **Materi Kuis Manasik:** Apakah kuis pada `ModulDetailScreen` ingin menggunakan format pilihan ganda interaktif dengan skor instant 100? (Direkomendasikan agar jamaah mendapatkan respon visual langsung).

---

## Proposed Changes

### 1. Sub-Halaman Dashboard

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/dashboard/screens/kabar_jamaah_screen.dart)
- Layar berita & pengumuman perjalanan haji dengan gambar hero, tanggal, kategori, dan tombol bagikan.

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/dashboard/screens/jadwal_haji_screen.dart)
- Timeline itinerary perjalanan haji lengkap dari Gelombang 1 Madinah hingga Puncak Armuzna.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/dashboard/screens/dashboard_screen.dart)
- Menghubungkan seluruh kartu dan tombol aksi di Dashboard ke `KabarJamaahScreen` dan `JadwalHajiScreen`.

---

### 2. Sub-Halaman & Fitur Manasik

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/manasik/screens/modul_detail_screen.dart)
- Tampilan detail bacaan doa, tata cara ibadah (misal Tawaf 7 Putaran / Sa'i), audio/video placeholder, dan kuis interaktif 3 soal pilihan ganda.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/manasik/screens/manasik_screen.dart)
- Navigasi tap setiap modul menuju `ModulDetailScreen`.

---

### 3. Peningkatan Checklist & Modal Tambah

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/checklist/screens/checklist_screen.dart)
- Menambahkan tombol Floating Action Button (FAB) **"Tambah Item"** dengan modal dialog input item kustom.

---

### 4. Sub-Halaman Profil & Bantuan

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/profil/screens/keluarga_screen.dart)
- Manajemen keluarga terhubung dengan opsi bagikan lokasi via WhatsApp/URL.

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/profil/screens/pusat_bantuan_screen.dart)
- Pertanyaan umum (FAQ) seputar ibadah haji, masalah gelang IoT, dan nomor darurat Kemenag / Pertolongan Pertama.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/profil/screens/profil_screen.dart)
- Mengaitkan seluruh item menu ke sub-halaman terkait.

---

## Verification Plan

### Automated Tests / Static Analysis
- Menjalankan `flutter analyze` untuk memastikan tidak ada compilation error:
  ```bash
  flutter analyze
  ```

### Manual Verification
1. **Navigasi 100% Tanpa Dead-End:**
   - Tap setiap tombol di Dashboard, Checklist, Manasik, Tracker, dan Profil -> pastikan seluruhnya membuka layar aktif dengan UI/UX modern.
