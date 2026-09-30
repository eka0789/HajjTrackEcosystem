# Integrasi Gelang BLE → Dashboard (ESP32 Gateway)

Gelang HajjCare-Link adalah **perangkat BLE** — dia hanya bicara Bluetooth
(radius ±10 m). VPS `103.247.9.185:8883` tidak terjangkau langsung oleh BLE.
Yang dibutuhkan adalah **BLE gateway** (ESP32) yang meneruskan tombol SOS &
telemetry gelang ke broker MQTT.

```
Gelang (BLE) ──► ESP32 (sketch ini) ──mqtts──► Mosquitto :8883 ──► iot-bridge ──► Supabase
                                                                          │
                                              incidents (source='wearable')
                                                                          │
                                                              Realtime ──► Dashboard Monitoring
```

> **Ini kenapa SOS fisik Anda "belum masuk"**: selama tidak ada perantara
> BLE→MQTT, broker tidak menerima apa pun (di log `iot-bridge` tidak tampak
> pesan masuk). Tombol SOS di gelang hanya menghasilkan iklan/notifikasi
> Bluetooth.

## 1. Buat user MQTT khusus gateway (sekali, di VPS)

`infra/mosquitto/config/acl.conf` sudah punya user `ble_gateway`
(hanya WRITE ke `hajjtrack/iot/panic|telemetry|heartbeat` — tidak bisa baca
data jamaah). Buat password-nya **dari host** — JANGAN via `docker compose exec`
(mount `passwd` di container berlabel `:ro` → `Read-only file system`):

```bash
cd ~/HajjTrackEcosystem
git pull
PW_BLE=$(openssl rand -hex 16)
docker run --rm -v "$PWD/infra/mosquitto/config:/mosquitto/config:z" \
  -e PW_BLE="$PW_BLE" \
  eclipse-mosquitto:2 sh -c '
    mosquitto_passwd -b /mosquitto/config/passwd ble_gateway "$PW_BLE"
  '
# pastikan pemiliknya tetap user container (perintah di atas menjalankan
# mosquitto_passwd sbg root; file lama tetap terbaca krn mode 644):
MQ_UID=$(docker run --rm eclipse-mosquitto:2 id -u)
sudo chown "$MQ_UID":"$MQ_UID" infra/mosquitto/config/passwd

echo "ble_gateway password: $PW_BLE   # isi MQTT_PASS di sketch ESP32"
docker compose -f docker-compose.iot.yml restart mqtt-broker   # broker hanya baca passwd saat start
```

> **Jangan jalankan ulang skrip langkah-4 runbook** (`mosquitto_passwd -c`):
> `-c` menolak file yang sudah ada ("File exists"), dan kalau dipaksa recreate,
> password `iot_bridge` berubah dari `MQTT_PASSWORD` di `.env` → bridge gagal
> auth (health 503). Menambah user baru cukup `mosquitto_passwd -b` tanpa `-c`.

## 2. Ambil CA sertifikat

```bash
# dari VPS ke laptop
scp root@103.247.9.185:~/HajjTrackEcosystem/infra/mosquitto/certs/ca.crt .
```

Buat tab baru di Arduino IDE bernama `ca_cert.ino`, isi:

```cpp
const char MQTT_CA_CRT[] = R"EOF(
-----BEGIN CERTIFICATE-----
...tempel isi ca.crt...
-----END CERTIFICATE-----
)EOF";
```

Sertifikat broker harus memuat IP publik di SAN; kalau gateway menolak
verifikasi, cek ulang langkah 3 runbook (`DEPLOY_IOT_VPS.md`) dan regenerate
cert dengan `IP:103.247.9.185`.

## 3. Kenali UUID gelang (sekali)

Set `#define MODE_SCAN 1` di sketch, flash, buka Serial Monitor 115200.
Sketch mencetak service + characteristic UUID gelang (`...24:8F` / `...22:45`).
Salin:
- **SERVICE_UUID** — service utama gelang
- **CHAR_BUTTON** — characteristic yang punya property **Notify** (atau Read)
  dan nilainya berubah saat tombol ditekan.

Kembalikan `MODE_SCAN 0`.

> Kalau gelang Anda ternyata punya WiFi/cellular bawaan (bukan BLE murni),
> lewati ESP32: firmware gelang cukup publish ke topic yang sama, atau pakai
> jalur HTTP — lihat §5.

## 4. Flash gateway

Sesuaikan blok **KONFIG** (WiFi, `MQTT_PASS`, `BRACELET_MAC` & `DEVICE_ID`),
lalu flash. Serial Monitor harus menampilkan:

```
Gelang ditemukan
MQTT connect... OK
SOS via notify aktif
```

Tekan tombol SOS di gelang → dalam ±1 detik ESP32 mencetak `published
hajjtrack/iot/panic: {...}`.

**Aturan penamaan yang menentukan berhasil/gagal:** `DEVICE_ID` yang dikirim
ke broker harus **sama persis** dengan `iot_devices.device_mac` di database
(huruf kecil, pemisah `:`), mis. `d8:fc:92:96:24:8f`. Beda kapitalisasi/format →
bridge membuang dengan log `Device ... tidak terdaftar`.

## 5. Uji end-to-end

```bash
# VPS — pakai device_id + jamaah_id ASLI (bukan placeholder)
cd ~/HajjTrackEcosystem
export $(grep -v '^#' services/iot-bridge/.env | grep IOT_API_KEY | xargs)
curl -s -X POST http://localhost:8001/api/v1/iot/panic \
  -H "X-API-Key: $IOT_API_KEY" -H "Content-Type: application/json" \
  -d '{"device_id":"d8:fc:92:96:24:8f","jamaah_id":"<uuid-jamaah-2-asli>","latitude":21.422487,"longitude":39.826206}'
```

`jamaah_id` asli diambil dari SQL Editor:

```sql
SELECT d.device_mac, d.jamaah_id FROM public.iot_devices d
WHERE d.device_mac = 'd8:fc:92:96:24:8f';
```

Respons sukses: `"persisted": true` + `incident_id` terisi. Yang terjadi
setelahnya: baris baru `incidents` (`source='wearable'`) + `iot_devices.is_panic
=true` → Supabase Realtime → dashboard Monitoring memunculkan SOS **tanpa
reload** (halaman harus terbuka dan login admin aktif).

Jalur alternatif tanpa MQTT (gateway/companion punya WiFi & HTTP client):
`POST http://103.247.9.185:8001/api/v1/iot/panic` dengan header `X-API-Key`
dan body JSON seperti curl di atas — iot-bridge menyimpan insiden lalu
men-publish ke broker.

## 6. Troubleshooting

| Gejala | Penyebab |
|---|---|
| ESP32 tak pernah `Gelang ditemukan` | `BRACELET_MAC` salah (harus uppercase untuk API BLE), gelang off/baterai habis, jarak >10 m |
| `Service UUID tidak cocok` | UUID belum diisi dari hasil MODE_SCAN |
| `MQTT connect rc=4/5` | user `ble_gateway` belum dibuat / password beda; `restart mqtt-broker` setelah `mosquitto_passwd` |
| TLS gagal | `ca.crt` tidak ter-copy utuh ke tab `ca_cert.ino`; cert broker tidak memuat IP di SAN |
| `PUBLISH GAGAL` di Serial | ACL menolak: topic di luar `hajjtrack/iot/*`, atau user yang dipakai bukan `ble_gateway` |
| Bridge log `Device ... tidak terdaftar` | `DEVICE_ID` ≠ `device_mac` DB (format/case); atau migration `20260930000001` belum dijalankan |
| Bridge log `Supabase client tidak tersedia` | `SUPABASE_SERVICE_ROLE_KEY` format salah (wajib JWT `eyJ...`, bukan `sb_secret_...`) — lihat Troubleshooting `DEPLOY_IOT_VPS.md` |
| Insiden masuk DB tapi dashboard diam | halaman Monitoring tidak terbuka / sesi admin kedaluwarsa; cek `incidents` ikut publication `supabase_realtime` |

## 7. Heartbeat & pemantauan baterai (opsional, fase berikutnya)

Topic `hajjtrack/iot/heartbeat` sudah didefinisikan di broker & ACL, tetapi
iot-bridge belum punya consumer-nya (belum ditulis ke `last_seen_at`).
Perluasan yang direncanakan: bridge menyimpan heartbeat → `status offline`
bila device diam > N menit, plus notifikasi push. Sampai saat itu, `last_seen_at`
di-update otomatis oleh setiap telemetry.
