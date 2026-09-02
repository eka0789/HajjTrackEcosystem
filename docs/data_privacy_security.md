# Kebijakan Kepatuhan Keamanan & Privasi Data (Data Privacy & Security Compliance)

Aplikasi HajjTrack mengelola data yang sangat sensitif, meliputi **Lokasi Presisi** (Geolocation) dan **Data Medis** (Rekam Kesehatan Dasar & Vital Signs). Dokumen ini menguraikan lapis keamanan yang diimplementasikan untuk melindungi data jamaah dan memenuhi standar kepatuhan regulasi.

## 1. Kepatuhan Regulasi (Compliance)
HajjTrack dirancang untuk patuh terhadap:
*   **UU Pelindungan Data Pribadi (PDP) Indonesia:** Sistem mengadopsi prinsip *Data Minimization* (hanya mengambil data yang diperlukan untuk operasional haji) dan *Right to be Forgotten* (data kesehatan detail otomatis dienkripsi/dihapus pasca-operasional jika diminta).
*   **Regulasi Data Arab Saudi:** Menggunakan metode pelacakan lokasi berbasis *closed-network* melalui ekosistem mandiri (BLE to Gateway) di area-area sensitif untuk menghindari pelanggaran privasi regulasi lokal.

## 2. Enkripsi dan Proteksi Data (Data Security Architecture)
*   **Data in Transit (Saat Pengiriman):** Seluruh komunikasi antara Gelang IoT ↔ Gateway ↔ API Server ↔ Web Admin/Mobile App dienkripsi menggunakan protokol **TLS/SSL (HTTPS) dan WSS** standar industri. Payload MQTT dari Gateway diamankan melalui kredensial perangkat yang spesifik (Device Authentication).
*   **Data at Rest (Saat Penyimpanan):** Basis data menggunakan PostgreSQL (Supabase) yang datanya tersimpan dalam media penyimpanan terenkripsi secara fisik di level *cloud provider*.
*   **Row Level Security (RLS):** Database HajjTrack mengimplementasikan RLS dengan ketat. Seorang pembimbing/admin KBIH A hanya bisa melihat koordinat dan data kesehatan jamaah dari KBIH A. Sistem memblokir akses ke data lintas-organisasi di level kernel database, bukan sekadar di level aplikasi.

## 3. Anonimisasi Data Pelaporan (Data Anonymization)
Untuk kebutuhan pelaporan harian/mingguan ke Kementerian Agama terkait analitik tren kesehatan jamaah atau kepadatan armada bus, HajjTrack menggunakan teknik anonimisasi. Data yang disajikan ke *Dashboard Analitik* adalah data agregat (misal: "30% jamaah lansia mengalami kelelahan tinggi hari ini") tanpa mengungkap identitas individual.

## 4. Mekanisme Otentikasi dan Otorisasi (Access Control)
*   **Petugas/Admin Command Center:** Menggunakan sistem *Role-Based Access Control* (RBAC). Admin Logistik hanya bisa melihat rute bus, sedangkan Tim Medis bisa melihat data *vital signs*.
*   **Keluarga (Companion App):** Keluarga di tanah air harus diberikan kode akses satu kali pakai (OTP) atau persetujuan (*consent*) digital dari sistem jamaah terkait sebelum dapat memantau lokasi keluarga mereka di Makkah.

Dengan arsitektur keamanan *Zero-Trust* ini, HajjTrack menjamin bahwa data vital jamaah aman dari peretasan eksternal maupun penyalahgunaan internal.
