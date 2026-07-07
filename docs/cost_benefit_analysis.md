# Cost-Benefit Analysis (RAB & Kelayakan Finansial) HajjTrack

Dokumen ini memaparkan simulasi Rencana Anggaran Biaya (RAB) dan Analisis Manfaat dari implementasi **HajjTrack Ecosystem** untuk membuktikan bahwa solusi ini sangat *feasible* secara ekonomi (Cost-Effective).

## 1. Asumsi Skala Implementasi (Simulasi)
*   **Target Implementasi:** 1 Kloter / KBIH (Misal: 400 Jamaah, 10 Bus).
*   **Komposisi Jamaah:** 80% Umum (320 orang), 20% Lansia/Risiko Tinggi (80 orang).

## 2. Estimasi Biaya Perangkat Keras (Capital Expenditure - CAPEX)
HajjTrack menggunakan strategi *Hybrid* untuk menekan biaya besar-besaran.
*   **BLE Beacon W6 (Jamaah Umum):** 320 unit x estimasi Rp 75.000/unit = Rp 24.000.000
*   **Gelang GPS Lansia (Risiko Tinggi):** 80 unit x estimasi Rp 450.000/unit = Rp 36.000.000
*   **BLE-WiFi Gateway MKGW1 (Di tiap Bus & Tenda Utama):** 12 unit x estimasi Rp 1.000.000/unit = Rp 12.000.000
*   **Total CAPEX Hardware per 400 Jamaah:** **~Rp 72.000.000**
    *(Artinya, biaya investasi *hardware* per jamaah hanya sekitar **Rp 180.000** — sangat terjangkau dibanding biaya asuransi atau haji plus).*

## 3. Estimasi Biaya Perangkat Lunak (Operational Expenditure - OPEX)
*   **Cloud & Server Infrastructure (AWS/Supabase):** Skalabilitas otomatis (Pay-as-you-go). Estimasi operasional sistem per musim haji per 400 user sangat kecil (< Rp 5.000.000).
*   **Lisensi / B2B SaaS Fee HajjTrack:** Biaya langganan platform oleh KBIH.

## 4. Analisis Manfaat Finansial (ROI) & Non-Finansial
Mengapa investasi Rp 180.000/jamaah ini sangat menguntungkan bagi KBIH dan Kemenag?
1.  **Penghematan Biaya Pencarian Orang Hilang:** Mencari jamaah tersesat membutuhkan pengerahan sumber daya (petugas perlindungan jamaah, transportasi tambahan). Dengan pelacakan presisi, biaya pengerahan tim SAR jamaah berkurang drastis.
2.  **Optimalisasi Logistik Bus (Cost Saving):** *Live tracking* memastikan tidak ada bus yang memutar jauh atau membuang bahan bakar karena disorientasi rute, serta memastikan manifest 100% penuh sebelum berangkat.
3.  **Penekanan Klaim Asuransi / Biaya Rumah Sakit (Healthcare Cost):** Sistem peringatan dini (*Early Warning System*) mendeteksi indikasi kelelahan ekstrim atau suhu lingkungan tinggi sebelum terjadi *heatstroke*. Evakuasi dini jauh lebih murah daripada perawatan ICU di Arab Saudi.
4.  **Peningkatan Reputasi Bisnis (KBIH):** Menjadi "Nilai Jual Premium" bagi penyelenggara Umrah/Haji Plus karena keluarga di tanah air merasa jauh lebih tenang (Peace of Mind).

## 5. Kesimpulan
Implementasi HajjTrack tidak menciptakan beban biaya baru, melainkan **merelokasi anggaran inefisiensi logistik masa lalu** menjadi investasi teknologi pencegahan yang berdampak langsung pada indeks kepuasan jamaah haji (IKJH).
