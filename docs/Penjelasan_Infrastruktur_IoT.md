# Infrastruktur IoT & Strategi Perangkat Keras HajjTrack Ecosystem

Dokumen ini disusun untuk menjelaskan arsitektur perangkat keras (IoT Hardware) dan perangkat lunak (*IoT Bridge*) dari ekosistem LogisHajj secara teknis dan strategis. Gunakan dokumen ini untuk meyakinkan dewan juri, BPKH, atau investor terkait **Kelayakan Bisnis (Feasibility)**, **Efisiensi Biaya (Cost-Efficiency)**, dan **Keandalan Teknis (Technical Reliability)**.

---

## 1. Strategi Perangkat Keras: "Hybrid Tiered Strategy"

Alih-alih menggunakan satu jenis *smartwatch* mahal untuk seluruh jamaah (yang akan sangat membebani biaya penyelenggaraan haji/BPIH), HajjTrack menggunakan strategi **Hybrid/Berlapis** berdasarkan profil risiko jamaah. Ini adalah bukti bahwa sistem dirancang secara realistis untuk skala ratusan ribu orang.

### A. Tier 1: Jamaah Umum (Target: 80% Populasi)
Untuk mayoritas jamaah yang sehat, fokus utama adalah pemantauan lokasi per-kloter dan sistem peringatan darurat.
*   **Perangkat (End-Node):** MOKOSmart W6 Wristband Beacon.
*   **Keunggulan Utama:**
    *   **Cost-Effective:** Sangat murah untuk produksi massal (skala MVP/Pilot).
    *   **Fitur Esensial:** Dilengkapi tombol SOS mekanik dan *3-axis accelerometer* untuk mendeteksi jatuh (Fall Detection).
    *   **Ketahanan Super:** Menggunakan baterai *coin-cell* (CR2032) yang bertahan hingga 13 bulan, mengeliminasi kerepotan jamaah untuk mengecas gelang setiap hari.

### B. Tier 2: Jamaah Lansia & Risiko Tinggi (Target: 20% Populasi)
Jamaah dengan komorbid medis atau risiko demensia rentan tersesat hingga ke luar radius tenda/bus.
*   **Perangkat (End-Node):** Gelang GPS Cellular (immecare GPS Tracking Bracelet) atau Lansitec BLE/Vital Tracker.
*   **Keunggulan Utama:**
    *   **Pelacakan Luas:** Menggunakan jaringan 4G/GPS yang bisa melacak di luar jangkauan gateway lokal.
    *   **Pemantauan Medis:** Dilengkapi sensor suhu badan, detak jantung (Heart Rate), dan *wear-detection* (peringatan otomatis jika gelang dilepas).

### C. Tier 3: Sensor Lingkungan Ekstrem (Heatstroke Prevention)
Menempatkan sensor suhu di pergelangan tangan jamaah seringkali tidak akurat. Oleh karena itu:
*   **Perangkat:** GAO RFID BLE Temperature & Humidity Beacon.
*   **Penempatan:** Dipasang secara strategis di langit-langit Bus, lorong Hotel, dan Tenda di Arafah/Mina.
*   **Fungsi:** Mengirimkan *alert* ke Command Center apabila suhu ruang (ambient temperature) melebihi batas bahaya (misal: >45°C), sebagai langkah preventif terhadap kasus *Heatstroke*.

---

## 2. Jaringan Distribusi: Peran Perangkat Gateway

Gelang BLE jamaah umum (MOKOSmart W6) tidak langsung terhubung ke internet. Hal ini menghemat baterai gelang.
*   **Perangkat Gateway:** MOKOSmart MKGW1 (BLE to WiFi/4G Gateway).
*   **Cara Kerja:** Gateway ini dipasang di setiap Bus Maktab dan Tiang Tenda. Gateway akan "memindai" hingga 300 gelang jamaah per detik di sekitarnya, mengumpulkan datanya, lalu menembakkannya ke server HajjTrack di *cloud*.
*   **Fitur Keselamatan Data (Fail-safe):** Jika jaringan internet seluler Arab Saudi sedang *down*, gateway ini mampu melakukan *offline buffering* (menyimpan data ke USB lokal sementara), dan mengirimkannya kembali saat internet stabil. Tidak ada data lokasi yang hilang.

---

## 3. Peran Layanan "IoT Bridge" (Perangkat Lunak Backend)

Di sisi server, HajjTrack memiliki layanan arsitektur terpisah bernama **IoT Bridge** (dibangun menggunakan FastAPI dan Python). Layanan inilah yang menjadi "Penerjemah" antara ribuan perangkat keras di lapangan dengan Database (Supabase) kita.

*   **Native MQTT Support:** Gateway MKGW1 menembakkan data menggunakan protokol ringan MQTT. *IoT Bridge* kita didesain secara asinkron untuk 'berlangganan' (*subscribe*) pada saluran (broker) MQTT tersebut, sehingga mampu menerima ribuan titik data per detik tanpa *bottleneck* (kemacetan data).
*   **Data Parsing & Filtering:** Tidak semua titik data mentah disimpan (untuk menghemat *storage*). *IoT Bridge* menyaring (*filtering*) data; hanya memperbarui status "Last Seen Location", tingkat baterai, dan meneruskan sinyal SOS secara *real-time* ke sistem *Web Admin*.
*   **Geofencing Engine:** *IoT Bridge* terus menghitung jarak jamaah dengan koordinat tendanya. Jika jamaah keluar dari radius aman, *IoT Bridge* akan otomatis memicu status "Keluar Zona (Wandering Off)" ke *Command Center*.

---

## 4. Kesimpulan Presentasi (Value Proposition)

Kombinasi antara **Hardware Hyrbrid yang tepat guna** dan **IoT Bridge (Software) yang tangguh** menjadikan HajjTrack bukan sekadar "Ide Konsep", melainkan:
1.  **Siap Implementasi (Deployable):** Menggunakan *off-the-shelf hardware* (perangkat keras yang sudah ada di pasaran) yang tinggal dihubungkan dengan infrastruktur API kita.
2.  **Sangat Masuk Akal Secara Ekonomi (Economically Feasible):** Membuktikan bahwa kita menekan biaya pengadaan dengan menggunakan arsitektur *Beacon-Gateway*, tanpa mengorbankan standar keamanan keselamatan.
3.  **Real-Time & Andal (Reliable):** Arsitektur MQTT memastikan *Command Center* tetap bisa beroperasi meski dengan ratusan ribu lalu lintas data secara bersamaan.
