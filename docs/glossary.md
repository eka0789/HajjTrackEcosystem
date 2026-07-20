# Glossary — Istilah HajjTrack Ecosystem

Kamus istilah domain haji/umrah & teknis proyek. Membantu onboarding kontributor non-domain.

---

## Istilah Domain Haji/Umrah

| Istilah | Definisi |
|---|---|
| **Haji** | Ibadah rukun Islam ke-5, dilakukan di Makkah pada musim haji. |
| **Umrah** | Ibadah ziarah ke Makkah di luar musim haji (haji kecil). |
| **Haji Plus** | Paket haji dengan biaya di atas reguler, antrian lebih cepat. |
| **Jamaah** | Orang yang melaksanakan ibadah haji/umrah — pengguna utama app. |
| **KBIH** | Kelompok Bimbingan Ibadah Haji — organisasi resmi pembimbing jamaah haji. |
| **PPIU** | Perusahaan Penyelenggara Perjalanan Ibadah Umrah — izin travel umrah. |
| **BPKH** | Badan Pengelola Keuangan Haji — pengelola dana haji Indonesia. |
| **Manasik** | Simulasi/praktik ritual haji sebelum berangkat. Di app: modul edukasi digital. |
| **Tawaf** | Mengelilingi Ka'bah 7 kali. |
| **Sa'i** | Berlari-lari kecil antara bukit Shafa & Marwah 7 kali. |
| **Wukuf** | Berdiam di Padang Arafah (9 Dzulhijjah) — rukun haji. |
| **Mabit** | Menginap di Muzdalifah & Mina (malam & hari Tasyrik). |
| **Arafah** | Padang di luar Makkah, lokasi wukuf. |
| **Mina** | Area tenda jamaah, ritual lempar jumrah. |
| **Muzdalifah** | Lokasi mabit antara Arafah & Mina. |
| **Jumrah** | Lemparan batu di Mina (Ula, Wustha, Aqabah). |
| **Embarkasi** | Keberangkatan jamaah dari asrama haji Indonesia. |
| **Asrama Haji** | Lokasi transit jamaah sebelum berangkat (embarkasi). |
| **Nomor Porsi** | Nomor antrian/kuota haji jamaah. |
| **Syarikah** | Mitra/perusahaan (sebagai tipe tenant di sistem). |
| **Petugas** | Staf lapangan KBIH/panitia. |
| **Panic Button** | Fitur SOS di app jamaah untuk sinyal darurat. |
| **Romboh** | Rombongan (grup jamaah satu KBIH/kloter). |
| **Kloter** | Kelompok terbang jamaah haji. |

## Istilah Teknis Sistem

| Istilah | Definisi |
|---|---|
| **Monorepo** | Satu repositori berisi multiple apps/services. |
| **Multi-tenant** | Arsitektur 1 sistem melayani banyak organisasi (tenant) terisolasi. |
| **Tenant** | Organisasi (KBIH/Travel) — isolasi datanya. |
| **RLS** | Row Level Security — kebijakan akses baris di PostgreSQL/Supabase. |
| **Service Role Key** | Key admin Supabase yang mem-bypass RLS (sangat sensitif). |
| **Anon Key** | Key publik Supabase, aman diekspos asal RLS ketat. |
| **Command Center** | Web admin (LogisHajj) untuk staf KBIH melacak jamaah. |
| **IoT Bridge** | Service jembatan perangkat IoT ↔ cloud via MQTT. |
| **API Gateway** | Service utama logika bisnis (FastAPI). |
| **MQTT** | Protokol messaging ringan untuk IoT. |
| **Broker (Mosquitto)** | Server pesan MQTT. |
| **Gelang Pintar / Smartband** | Perangkat wearable jamaah (BLE/RFID) untuk tracking. |
| **BLE** | Bluetooth Low Energy — protokol komunikasi gelang. |
| **Telemetry** | Data sensor berkala (lokasi, baterai, vital) dari gelang. |
| **Incident** | Kejadian darurat (hilang/sakit/panic/kecelakaan/panas ekstrem). |
| **Offline Buffering** | Menyimpan data lokal saat internet putus, sinkron saat sambungan kembali. |
| **Blank Spot** | Area tanpa/lumpuh sinyal seluler (umum di Arafah/Mina). |
| **Gateway (IoT)** | Perangkat pengumpul data gelang di bus/tenda (mis. MOKOSmart MKGW1). |
| **SOS** | Sinyal darurat dari jamaah (= Panic). |
| **PITR** | Point-In-Time Recovery — fitur backup DB Supabase ke timestamp. |
| **RBAC** | Role-Based Access Control — akses berbasis peran. |

## Akronim Cepat

| Akronim | Kepanjangan |
|---|---|
| KBIH | Kelompok Bimbingan Ibadah Haji |
| BPKH | Badan Pengelola Keuangan Haji |
| PPIU | Perusahaan Penyelenggara Perjalanan Ibadah Umrah |
| SOS | Save Our Souls (sinyal darurat) |
| RLS | Row Level Security |
| RBAC | Role-Based Access Control |
| BLE | Bluetooth Low Energy |
| RFID | Radio-Frequency Identification |
| MQTT | Message Queuing Telemetry Transport |
| PITR | Point-In-Time Recovery |
| PDP | Pelindungan Data Pribadi (UU) |
| MVP | Minimum Viable Product |
| SSR | Server-Side Rendering |

## Referensi Dokumen Terkait
- Konsep produk: [`HajjTrack_Ecosystem_PRD_v2.md`](./HajjTrack_Ecosystem_PRD_v2.md)
- SOP lapangan: [`field_operational_sop.md`](./field_operational_sop.md)
- Risiko: [`risk_mitigation_plan.md`](./risk_mitigation_plan.md)
