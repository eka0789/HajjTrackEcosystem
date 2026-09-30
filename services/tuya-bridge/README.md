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
                                                        │  polling DP status (2s)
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

1. https://iot.tuya.com → **Cloud → Cloud Development** → buat project
   (pilih **Data Center** terdekat; catat region-nya).
2. Di project: **Link Feature** → tambah device/gelang & gateway Anda
   (pairing via aplikasi Smart Life dulu, device muncul di daftar).
3. **API Explorer** → grant/authorize API (gratis):
   - `devices` / *Query Device Details* → `GET /v1.0/devices/{id}/status`
     (butuh scope ini saja untuk mode polling).
4. Catat **Access ID / Access Secret** (menu **Overview** project).
5. Dari daftar device, catat **device_id Tuya** gelang ANDA.
6. Temukan **DP code SOS**: buka device → *Device Detail / DP* — atau klik
   tombol SOS di gelang saat halaman API Explorer terbuka, DP yang nilainya
   berubah (biasanya `emergency_event` / `sos` / `panic_button` / DP boolean
   lain) adalah target. Isi di `TUYA_DEVICE_MAP` (boleh >1, pisahkan koma).
7. Beri API ini izin ke device: project → **Devices → authorize device to
   project** bila device belum otomatis terlihat.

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
4. Delay total realistis: 2–5 detik (tekan → cloud Tuya → poll → bridge).

## Keterbatasan & catatan

- **Latency & dedup**: polling 2 dtk + debounce 15 dtk; SOS tidak pernah
  dobel, tapi jika tombol melepas DP cepat (<2 dtk) bisa terlewat — turunkan
  `TUYA_POLL_SECONDS` atau pakai **Tuya Message Auth / MQTT push** (level 2
  API "message subscribe", lihat API Explorer → *Message*) untuk push real.
- **Koordinat**: gelang Tuya umumnya tanpa GPS; `lat/lng` di DEVICE_MAP
  dipakai (statis lokasi maktab). Bridge iot-bridge menyimpannya apa adanya;
  untuk posisi per-jamaah, companion app HP yang mengirim GPS (sudah ada
  jalurnya di `apps/mobile`).
- **`jamaah_id`**: endpoint `/iot/panic` mensyaratkan field ini non-kosong,
  tetapi bila `device_mac` dikenali DB (migration `20260930000001` sudah jalan),
  identitas dari DB yang dipakai — nilai dummy di DEVICE_MAP aman.
- **Kunci API Tuya = rahasia** — `.env` ini jangan di-commit; sama perlakuannya
  dengan `services/iot-bridge/.env`.
- Rate limit Tuya free tier cukup untuk 2 perangkat @2 detik.
- Versi awal = **polling DP status** (`GET /v1.0/devices/{id}/status`). Bila
  Tuya menolak dengan code `1100/1106` → cek sign style env
  `TUYA_SIGN_STYLE=no-version`; bila device status kosong → device belum
  di-authorize ke project.
