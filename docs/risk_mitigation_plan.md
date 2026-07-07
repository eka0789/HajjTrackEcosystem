# Mitigasi Risiko & Rencana Pemulihan Bencana (Risk Mitigation & Disaster Recovery Plan)

Ekosistem HajjTrack digunakan dalam kondisi yang sangat dinamis, ekstrim, dan berisiko tinggi (kepadatan jutaan manusia, suhu sangat panas, dan potensi infrastruktur komunikasi lumpuh). Dokumen ini memetakan mitigasi skenario terburuk (*Worst-Case Scenarios*).

## Skenario Risiko 1: Sinyal Internet (*Blank Spot*) / Down di Arafah & Mina
Di area kritis dengan jutaan manusia, sinyal seluler lokal Arab Saudi seringkali lumpuh (*network congestion*).
*   **Mitigasi (Offline Buffering):** Gateway (MOKOSmart MKGW1) di bus dan tenda dilengkapi dengan kapasitas *local cache/storage*. Saat internet terputus, gateway akan mengumpulkan dan menyimpan data gelang jamaah secara lokal (Offline Mode). Begitu jaringan kembali stabil, sistem akan melakukan sinkronisasi otomatis (*Bulk Data Push*) ke *Cloud*.
*   **Sistem Smesh Lokal:** Sesama perangkat (seperti perangkat HP panitia) dapat saling berinteraksi via Bluetooth lokal tanpa memerlukan internet jika menggunakan modul *tracker* langsung dari HP untuk penemuan jamaah hilang jarak dekat.

## Skenario Risiko 2: Baterai Gelang Pintar Jamaah Habis / Mati
*   **Mitigasi (Pemilihan Hardware):** Menggunakan BLE Beacon (Tier 1) yang mengandalkan baterai sel dengan umur hingga 13 bulan *non-stop*. Kemungkinan baterai habis di tengah operasi (durasi 40 hari haji) hampir 0%.
*   **Mitigasi (Battery Alert):** Jika menggunakan gelang GPS/Vital (Tier 2), sistem memiliki ambang batas peringatan baterai lemah (Battery Low Alert). Jika baterai <15%, Command Center akan mendapat notifikasi dan mengirim arahan ke ketua regu untuk segera mengisi daya gelang jamaahnya.

## Skenario Risiko 3: Gelang Dilepas, Hilang, atau Berpindah Tangan
*   **Mitigasi (Wear Detection):** Perangkat gelang Lansitec/immecare (Tier 2) memiliki sensor sentuhan kulit (*wear-detection*). Jika gelang dilepas dari tangan, *Alert* "Gelang Dilepas" akan langsung muncul di *Dashboard Admin*.
*   **SOP Kehilangan:** Jika gelang benar-benar hilang, Admin KBIH dapat seketika menonaktifkan ID gelang lama dari *database* (sehingga data medis jamaah tidak terekspos jika ditemukan orang lain) dan "memasangkan" (*pairing*) gelang cadangan (QR-Code *scan*) ke identitas jamaah tersebut dalam hitungan detik.

## Skenario Risiko 4: Lonjakan Trafik Server (Server Overload)
Pada saat puncak pergerakan Arafah - Muzdalifah - Mina (Armuzna), ratusan ribu data per detik (*Heartbeat*, GPS) masuk bersamaan.
*   **Mitigasi (Arsitektur Asinkron & Auto-Scaling):** 
    *   Penggunaan **MQTT Broker** yang sangat ringan dirancang khusus untuk menangani trafik IoT massal (*high throughput*).
    *   Penggunaan arsitektur berbasis *Cloud* (FastAPI + Supabase) memungkinkan *Auto-scaling*. Sistem otomatis menambah kapasitas komputasi (RAM/CPU) secara elastis begitu trafik melonjak dan menurunkannya saat sepi, mencegah *server crash/downtime*.

Dengan Rencana Mitigasi berlapis ini, Operasional HajjTrack dijamin mencapai tingkat ketersediaan (SLA - *Service Level Agreement*) 99.9% selama puncak musim Haji.
