# Standard Operating Procedure (SOP) Operasional Lapangan HajjTrack

Untuk membuktikan bahwa sistem HajjTrack **mudah diterapkan di lapangan (User-Friendly)** dan tidak membebani tugas Panitia Penyelenggara, berikut adalah SOP Singkat siklus penggunaan (Life-Cycle) perangkat IoT HajjTrack.

## 1. Fase Persiapan & Keberangkatan (Embarkasi Asrama Haji)
*   **Aktivitas:** Pemberian Gelang Pintar kepada Jamaah.
*   **SOP Petugas:**
    1.  Petugas asrama haji memindai Barcode/QR Code Paspor Jamaah menggunakan aplikasi *Mobile Admin*.
    2.  Petugas memindai (*scan*) QR Code yang tertempel di fisik Gelang BLE (MOKOSmart W6) / GPS.
    3.  **Proses Pairing Selesai:** Sistem otomatis mengikat ID Gelang tersebut ke rekam medis dan data jamaah bersangkutan di *Cloud*. Total waktu: < 10 detik per jamaah.
*   **Aktivitas Jamaah:** Jamaah langsung mengunduh Aplikasi HajjTrack *Mobile*, dan *login* menggunakan nomor paspor. Aplikasi otomatis terhubung dengan gelang mereka.

## 2. Fase Mobilitas (Pergerakan Bus / Armuzna)
*   **Persiapan Armada:** Perangkat Gateway (MKGW1) dipasang di soket USB atau listrik di area kemudi Bus. Saat bus menyala, Gateway aktif otomatis (*Auto-Start*).
*   **SOP Logistik:**
    1.  Saat jamaah menaiki bus, Gateway akan secara otomatis memindai (*scan*) kehadiran jamaah (Radius 20-50m).
    2.  Petugas Ketua Kloter di aplikasi *Mobile* atau *Command Center* dapat langsung melihat **Manifest Digital** (Misal: "Bus 04: Kapasitas 45, Terisi 45, Kurang: Bp. Fulan").
    3.  Bus tidak diizinkan jalan jika aplikasi menunjukkan warna *merah* (ada anggota belum naik).
    4.  Selama perjalanan, rute Bus dipantau via GPS yang ada di Gateway Bus, bukan menyedot baterai HP jamaah.

## 3. Fase Menetap (Di Tenda Mina / Arafah)
*   **Persiapan Infrastruktur:** Gateway dipasang di setiap sudut tenda utama Kloter. Di tengah plafon tenda dipasang sensor *Environmental* (Suhu/Kelembapan).
*   **SOP Pemantauan (Geofencing & SOS):**
    1.  Sistem Gateway menciptakan "Radius Aman" (Tenda).
    2.  Jika ada jamaah demensia/lansia berjalan keluar area tenda melebihi jangkauan Gateway (hilang sinyal > 5 menit), *Command Center* menerima **Alert Keluar Zona**.
    3.  Jika jamaah tersesat di keramaian lempar Jumrah, jamaah cukup menekan lama (3 detik) tombol mekanik **SOS** di gelang.
    4.  Gelang akan mengirim *broadcast SOS*, ditangkap oleh Gateway terdekat di area tersebut, dan Posko Kesehatan dapat mendeteksi koordinat terakhirnya.

## 4. Fase Kepulangan (Debarkasi Asrama Haji)
*   **Aktivitas:** Pengumpulan dan Reset Data.
*   **SOP Petugas:**
    1.  Jamaah mengembalikan Gelang IoT di Asrama Debarkasi.
    2.  Gelang dimasukkan ke kotak *Sterilization & Reset Station*.
    3.  Secara kolektif (via *software batch*), sistem akan menghapus kaitan (*un-pair*) identitas jamaah tahun ini dari semua ID Gelang (*Factory Reset* status) sesuai regulasi perlindungan data pribadi.
    4.  Gelang dicuci/disterilkan, disimpan, dan siap digunakan kembali untuk kloter atau musim haji tahun depan. (Tingkat dapat didaur ulang / *Reusability* 100%).

Dengan SOP ini, penerapan HajjTrack Ecosystem menjamin operasional yang sangat **Seamless**, canggih di belakang layar, namun sangat sederhana secara operasional bagi Panitia dan Jamaah.
