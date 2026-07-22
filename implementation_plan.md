# Rencana Integrasi & Perbaikan Aplikasi Mobile HajjTrack (Flutter Mobile App)

Dokumen ini berisi rencana aksi untuk menuntaskan integrasi aplikasi mobile **HajjTrack** (`apps/mobile`) dengan **API Gateway** (`services/api-gateway`), **IoT Bridge** (`services/iot-bridge`), dan **Web Admin** (`apps/web-admin`) agar berstatus **100% Production Ready**.

---

## User Review Required

> [!IMPORTANT]
> **Poin Utama Integrasi Aplikasi Mobile:**
> 1. **Pemasangan Alur Login & Session Token:** Menambahkan `LoginScreen` (`lib/features/auth/screens/login_screen.dart`) dan `AuthService` (`SharedPreferences`) untuk menyimpan token otentikasi JWT secara aman.
> 2. **Koreksi API Client Base URL & Headers:**
>    - `api-gateway` (Port 8000): Untuk endpoint `/auth/login`, `/jamaah/dashboard`, `/jamaah/checklist`, `/jamaah/manasik`, dan `/jamaah/documents`.
>    - `iot-bridge` (Port 8001): Untuk endpoint `/iot/panic` dan `/iot/telemetry` yang membutuhkan header `X-API-Key: hajjtrack-secret-device-key`.
> 3. **Integrasi Data Real-Time Per Layar:**
>    - **Dashboard Screen:** Menghapus `'dummy_token'` dan menggunakan token asli hasil login.
>    - **Checklist Screen:** Mengambil & memperbarui checklist ibadah secara live via API Gateway (`PATCH /jamaah/checklist/{id}`).
>    - **Manasik Screen:** Mengambil modul & memperbarui progres quiz via API Gateway (`POST /jamaah/manasik/{id}/complete`).
>    - **Tracker Screen (Panic SOS):** Mengirim sinyal darurat *Panic Alert* nyata ke IoT Bridge (Port 8001) dengan header `X-API-Key` dan koordinat real-time.
>    - **Profil Screen:** Menampilkan profil jamaah yang sedang login, kontak darurat, serta aksi *Logout*.
> 4. **Penambahan Layar Baru (Dokumen Jamaah):** Menambahkan `DokumenScreen` (`lib/features/profil/screens/dokumen_screen.dart`) untuk melihat paspor, visa, dan sertifikat kesehatan.

---

## Open Questions

> [!QUESTION]
> 1. **Fallback Mode Offline:** Apakah aplikasi mobile perlu mendukung *Mock/Offline Mode* otomatis apabila koneksi internet ke API Gateway lokal tidak dapat terjangkau? (Direkomendasikan agar aplikasi tidak *crash* saat demonstrasi tanpa backend aktif).

---

## Proposed Changes

### 1. Core Network & Auth Services

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/core/services/auth_service.dart)
- Mengelola simpan/baca/hapus JWT auth token, `jamaah_id`, nama user, dan email di `SharedPreferences`.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/core/network/api_client.dart)
- Memisahkan `apiGatewayUrl` (`http://10.0.2.2:8000/api/v1`) dan `iotBridgeUrl` (`http://10.0.2.2:8001/api/v1`).
- Menambahkan header `X-API-Key` pada panggilan ke `iot-bridge`.
- Menambahkan method `updateChecklistStatus`, `completeManasikModule`, dan `getDocuments`.

---

### 2. Authentication Feature

#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/auth/screens/login_screen.dart)
- Tampilan login presisi dengan Material 3 theme, validasi input, dan tombol login yang memanggil `ApiClient.login`.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/main.dart)
- Memeriksa ketersediaan session token saat app pertama kali dibuka. Jika belum login -> arahkan ke `LoginScreen`, jika sudah login -> masuk ke `MainScreen`.

---

### 3. Screen Integrations & Polish

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/dashboard/screens/dashboard_screen.dart)
- Mengganti `'dummy_token'` dengan token JWT dari `AuthService`.
- Menampilkan data profil, status gelang IoT, dan estimasi keberangkatan real.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/checklist/screens/checklist_screen.dart)
- Mengambil item checklist dari backend dan mendukung centang item secara interaktif.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/manasik/screens/manasik_screen.dart)
- Mengisi daftar modul manasik dari backend dan meng-update skor quiz ketika selesai.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/tracker/screens/tracker_screen.dart)
- Pemicu tombol *Panic Button SOS* yang langsung mengirim `POST /api/v1/iot/panic` ke `iot-bridge` dengan header `X-API-Key` dan menginfokan pengguna via SnackBar.

#### [MODIFY] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/profil/screens/profil_screen.dart)
#### [NEW] [file basename](file:///C:/Users/Admin/HajjTrackEcosystem/apps/mobile/lib/features/profil/screens/dokumen_screen.dart)
- Menampilkan info akun jamaah yang terotentikasi, tombol menuju *Dokumen Saya*, dan tombol *Keluar (Logout)*.

---

## Verification Plan

### Automated / Code Tests
- Menjalankan static analysis Dart/Flutter untuk memastikan 0 syntax/type errors:
  ```bash
  flutter analyze (atau dart analyze)
  ```

### Manual Verification
1. **Pengecekan Alur Login & Logout:**
   - Buka aplikasi -> Login dengan kredensial -> Masuk ke Beranda -> Buka Profil -> Klik Logout -> Kembali ke Halaman Login.
2. **Pengecekan Integrasi SOS Panic Alert ke Command Center Web Admin:**
   - Tekan tombol Panic di Mobile App -> Buka Dasbor Web Admin (`/admin`) -> Pastikan kartu insiden darurat P0 muncul secara real-time.
