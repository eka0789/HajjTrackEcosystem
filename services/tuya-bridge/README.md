# tuya-bridge — adapter Gelang/Gateway Tuya → HajjTrack

## Kenapa adapter ini perlu

MAC gelang (`d8:fc:92:96:*`) dan gateway (`bc:35:1e:6a:f2:c9`) sama-sama
terdaftar atas **Tuya Smart Inc.** (cek OUI). Artinya perangkat Anda bukan
BLE-gateway yang bisa di-flash sendiri — firmware aslinya berbicara ke
**cloud Tuya** (aplikasi Smart Life / Tuya Smart). Tombol SOS gelang naik ke
cloud Tuya lewat gateway, dan tidak pernah menyentuh broker `103.247.9.185` —
itulah sebabnya SOS fisik tidak muncul di dashboard.

Adapter ini menutup jarak itu:

```
Tombol SOS → Gelang (BLE) → Gateway Tuya (WiFi) → Cloud Tuya
                                                        │  polling DP status (5s, backoff saat kuota habis)
                                                        ▼
                                    services/tuya-bridge (Python, di VPS)
                                                        │  POST /api/v1/iot/panic
                                                        ▼
                          iot-bridge:8001 → Supabase incidents + is_panic
                                                        ▼
                                     Realtime → dashboard Live Monitoring
```

`firmware/esp32-ble-gateway/` (jalur MQTT langsung) tidak diperlukan lagi
selama perangkat Tuya tetap firmware bawaan.

## 1. Aktifkan Tuya Cloud API

1. https://iot.tuya.com → **Cloud → Cloud Development** → pilih/daftar project
   yang dipakai. Buka halaman detail project: **Data Center** tertera disitu
   (tidak bisa diganti setelah project dibuat).
2. Di project: **Link Feature / Devices** → pastikan gelang & gateway terdaftar
   (pairing via aplikasi Smart Life, device auto-muncul di resource project tsb).
3. **API Explorer** → grant/authorize API (gratis):
   `devices` / *Query Device Details* → `GET /v1.0/devices/{id}/status`
   (scope ini saja cukup untuk mode polling).
4. Catat **Access ID / Access Secret** (halaman project / **Overview**).
5. Dari daftar device, catat **device_id Tuya GELANG** (bukan gateway — yang
   punya DP tombol SOS adalah gelang; gateway hanya jembatan radio).
6. Temukan **DP code SOS**: buka device → *Device Detail / DP* — atau klik
   tombol SOS di gelang saat halaman API Explorer terbuka, DP yang nilainya
   berubah (biasanya `emergency_event` / `sos` / `panic_button` / DP boolean
   lain) adalah target. Isi di `TUYA_DEVICE_MAP` (boleh >1, pisahkan koma).

### Region / Endpoint API

Tuya OpenAPI resmi HANYA melayani 4 domain (sumber: SDK resmi `tuya-iot-py-sdk`):

| TUYA_REGION | Endpoint | Data Center console |
|---|---|---|
| `cn` | `https://openapi.tuyacn.com` | China |
| `us` | `https://openapi.tuyaus.com` | United States |
| `eu` | `https://openapi.tuyaeu.com` | Europe |
| `in` | `https://openapi.tuyain.com` | India |

> **Tidak ada `sg` / `tuyaglobal`** — hostname itu tidak pernah ada di SDK
> resmi dan hanya menyebabkan connect timeout (pernah dialami user). Project
> baru di console kadang memakai **Server URL khusus**: buka project → **API
> Explorer**, salin URL yang tampil, isi `TUYA_API_BASE`. Cara tercepat
> menemukan yang benar: `python tuya_bridge.py --probe` (§2).

## 2. Jalankan di VPS (satu host yang sama)

```bash
cd ~/HajjTrackEcosystem && git pull
cd services/tuya-bridge
cp .env.example .env

# Isi IOT_API_KEY OTOMATIS dari nilai live container bridge (dijamin sama persis):
KEY=$(docker compose -f ../../docker-compose.iot.yml exec -T iot-bridge printenv IOT_API_KEY)
sed -i "s|^IOT_API_KEY=.*|IOT_API_KEY=$KEY|" .env
echo "IOT_API_KEY terisi: $KEY"      # hex-only, aman utk sed/systemd EnvironmentFile

nano .env        # tinggal isi TUYA_ACCESS_ID/SECRET, REGION, DEVICE_MAP
python3 -m venv venv && venv/bin/pip install -r requirements.txt

# Cari Data Center project kamu otomatis (token diuji ke 4 endpoint resmi):
venv/bin/python tuya_bridge.py --probe
# -> baris "TOKEN OK  <-- pakai TUYA_REGION=xx" adalah region yang benar;
#    salin ke .env. Kalau SEMUA "tidak terjangkau": VPS tidak bisa akses
#    internet keluar (cek keamanan/cloud firewall egress 443).

venv/bin/python tuya_bridge.py            # jalan foreground utk tes
```

> Nilai `IOT_API_KEY` adalah yang di-generate `openssl rand -hex 32` pada
> langkah 5 deploy (tersimpan di `services/iot-bridge/.env` VPS). Cara di atas
> membacanya langsung dari container yang sedang jalan — jangan mengetik ulang
> manual (typo = 401 `Invalid API key` dari bridge, gejalanya mirip masalah
> Supabase key yang sudah pernah dialami). Fallback bila exec tidak bisa:
> `KEY=$(grep '^IOT_API_KEY=' ../../services/iot-bridge/.env | cut -d= -f2- | tr -d '"')`.

Jalankan permanen (pilih salah satu):

```bash
# systemd
sudo tee /etc/systemd/system/tuya-bridge.service >/dev/null <<'EOF'
[Unit]
Description=HajjTrack Tuya bridge
After=network-online.target
[Service]
WorkingDirectory=/root/HajjTrackEcosystem/services/tuya-bridge
EnvironmentFile=/root/HajjTrackEcosystem/services/tuya-bridge/.env
ExecStart=/root/HajjTrackEcosystem/services/tuya-bridge/venv/bin/python tuya_bridge.py
Restart=always
[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload && sudo systemctl enable --now tuya-bridge
journalctl -u tuya-bridge -f
```

## 3. Uji end-to-end

1. `journalctl -u tuya-bridge -f` — harus tampil `Tuya access token OK`,
   `Mulai polling 1 device`.
2. TOMBOL SOS DITEKAN pada gelang → dalam ≤ POLL_SECONDS + DEDUP terlihat
   `SOS d8:fc:92:96:24:8f -> bridge 200: {...persisted...}`.
3. Cek dashboard Monitoring → SOS muncul realtime; `incidents` bertambah
   (`source='wearable'`), `iot_devices.is_panic=true` baris gelang tsb.
4. Delay total realistis: 3–8 detik (tekan → cloud Tuya → poll ≤5 dtk → bridge).
5. Baterai: tiap `TUYA_BATTERY_PUSH_SECONDS` (default 5 menit) terlihat
   `Baterai d8:fc:92:96:24:8f = 87% -> bridge OK`, dan kolom baterai
   jamaah tsb di dashboard Monitoring ikut ter-update (realtime via
   `iot_devices` UPDATE).

## Baterai gelang (DP `battery_percentage`)

Gelang melaporkan sisa baterai sebagai DP `battery_percentage` (terkonfirmasi
via `--watch`). Adapter membacanya dari polling status yang sama dengan SOS,
lalu mengirimkannya lewat dua jalur:

- **Saat SOS** — field `battery_level` ikut di `POST /api/v1/iot/panic`;
  iot-bridge meng-update `iot_devices.battery_level` + `is_panic` sekaligus.
- **Berkala** — `POST /api/v1/iot/battery` (endpoint khusus, karena gelang
  Tuya tidak punya GPS sehingga endpoint telemetry yang mensyaratkan
  koordinat tidak bisa dipakai). Update ini sinkron ke DB dan juga
  me-refresh `last_seen_at`, sehingga status koneksi (online/idle/offline)
  di dashboard akurat dari perangkat asli.

Variabel `.env` terkait: `TUYA_BATTERY_PUSH_SECONDS` (interval kirim,
`0` = matikan; baterai tetap ikut saat SOS) dan `TUYA_BATTERY_DPS` (kode DP
baterai, default `battery_percentage`, boleh beberapa dipisah koma).

## Kuota trial Tuya (code 28841004) — baca ini

Paket **trial IoT Core hanya 10k–50k request/bulan**. Polling 2 perangkat
@2 detik = ±86.400 req/hari → kuota habis dalam hitungan jam (insiden
2026-10-05: `API menolak {'code': 28841004, 'msg': 'IoT Core trial quota is
exhausted.'}` — token OK, tapi query DP status ditolak).

Mitigasi yang sudah tertanam di adapter:

- Default `TUYA_POLL_SECONDS=5` (hemat ±60% kuota; DP `sos_state` bertahan
  ±10 detik sehingga SOS tetap tertangkap, delay maksimal 5 detik).
- **Backoff otomatis**: begitu API menjawab `28841004`, polling mundur
  300 → 600 → 1200 → maks 1800 detik (`TUYA_QUOTA_BACKOFF_SECONDS` mengatur
  titik awal) dan **pulih sendiri** begitu kuota kembali — tanpa restart
  service. Log ERROR berisi instruksi, muncul maksimal tiap 30 menit agar
  `journalctl` tidak banjir.
- Peringatan startup bila polling < 3 detik.

Tindakan yang harus dilakukan manusia (pilih salah satu):

1. **Perpanjang trial gratis**: console iot.tuya.com → Cloud → Services →
   IoT Core → **Extend Trial Period**. Cara paling cepat.
2. **Buat Cloud Project baru** (trial baru) lalu pindahkan Access ID/Secret
   dan authorize ulang device ke project tsb.
3. Jangka panjang / skala besar: keluar dari polling — pakai **message
   subscription** (push) atau firmware sendiri (lihat analisis kapasitas
   `tuya-capacity-analysis` di dokumen arsitektur).

## Keterbatasan & catatan

- **Latency & dedup**: polling 5 dtk + debounce 15 dtk; SOS tidak pernah
  dobel, tapi jika tombol melepas DP cepat (<5 dtk) bisa terlewat — dan
  menurunkan `TUYA_POLL_SECONDS` membakar kuota trial (lihat bagian kuota
  di atas). Jalur bebas-kuota & latensi rendah: **Tuya Message
  Subscription** (push, API Explorer → *Message*) atau firmware sendiri.
- **Koordinat**: gelang Tuya umumnya tanpa GPS; `lat/lng` di DEVICE_MAP
  dipakai (statis lokasi maktab). Bridge iot-bridge menyimpannya apa adanya;
  untuk posisi per-jamaah, companion app HP yang mengirim GPS (sudah ada
  jalurnya di `apps/mobile`).
- **`jamaah_id`**: endpoint `/iot/panic` mensyaratkan field ini non-kosong,
  tetapi bila `device_mac` dikenali DB (migration `20260930000001` sudah jalan),
  identitas dari DB yang dipakai — nilai dummy di DEVICE_MAP aman.
- **Kunci API Tuya = rahasia** — `.env` ini jangan di-commit; sama perlakuannya
  dengan `services/iot-bridge/.env`.
- **Kuota trial Tuya sangat kecil** — polling @2 dtk membakarnya dalam
  hitungan jam (code 28841004); default 5 dtk + backoff otomatis sudah
  mengatasi, lihat bagian "Kuota trial Tuya" di atas.
- Signature sudah mengikut algoritma resmi SDK (`str_to_sign` newline +
  SHA256(body), HMAC UPPERCASE). Bila device status kosong / API menolak
  `1100/1106/2009` → region/Server URL salah: jalankan `--probe`, dan/atau
  salin **Server URL** yang tampil di API Explorer project ke `TUYA_API_BASE`.
