# 📡 Deploy IoT Gateway (iot-bridge + MQTT Broker) ke VPS

**Target:** VPS Linux always-on (mis. Oracle Cloud / DigitalOcean / IDCloudHost).
**Stack:** `docker-compose.iot.yml` → Mosquitto (TLS, port 8883) + iot-bridge (FastAPI, port 8001).
**Catatan:** api-gateway & web-admin tetap di Vercel, TIDAK perlu dijalankan di VPS ini.

Ganti `IP_PUBLIK_VPS` di semua perintah dengan IP publik atau domain VPS Anda (mis. `mqtt.hajjtrack.id`).

> **Dua jalur deploy:**
> - **Langkah 1–6 di bawah = jalur manual `docker compose`** — direkomendasikan untuk stack ini (hanya 2 container, MQTT butuh expose port non-HTTP langsung). Cukup 1 CPU / 1 GB RAM.
> - **Langkah 10 = jalur Coolify (GUI)** — jika ingin dashboard manajemen, log web, auto-redeploy saat `git push`. Butuh **2 core / 2 GB RAM / 10 GB disk** minimum.

---

## 1. Siapkan VPS (Docker)

```bash
# Install Docker + Compose plugin
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # logout & login lagi agar tanpa sudo

# Verifikasi
docker --version && docker compose version

# Firewall: buka port untuk perangkat gelang
# Pilih sesuai OS VPS — cek dulu: cat /etc/os-release
#   Ubuntu/Debian  -> pakai ufw (perintah di bawah blok ini)
#   AlmaLinux/RHEL -> pakai firewalld:
sudo firewall-cmd --permanent --add-port=22/tcp
sudo firewall-cmd --permanent --add-port=8883/tcp   # MQTT over TLS - WAJIB (gelang connect ke sini)
sudo firewall-cmd --permanent --add-port=8001/tcp   # HTTP ingest - hanya jika device pakai endpoint HTTP
sudo firewall-cmd --reload
sudo firewall-cmd --list-ports
# Ubuntu/Debian: sudo ufw allow 8883/tcp && sudo ufw allow 8001/tcp && sudo ufw enable
```

> Jika VPS punya security group/cloud firewall (Oracle/AWS/GCP), izinkan juga ingress TCP 8883 (dan 8001 bila dipakai).
> Catatan: port 8883 BUKAN HTTP — mengetesnya lewat browser `http://IP:8883` akan selalu gagal. Gunakan `openssl s_client` / `mosquitto_pub` (lihat langkah 7/8).

## 2. Ambil Kode

```bash
git clone https://github.com/eka0789/HajjTrackEcosystem.git
cd HajjTrackEcosystem
```

## 3. Generate Sertifikat TLS MQTT

```bash
cd infra/mosquitto/scripts
bash generate-mqtt-certs-production.sh IP_PUBLIK_VPS
cd ../../..

# WALIDIK: container Mosquitto jalan sebagai user non-root — private key
# (chmod 600, owner root) tidak akan terbaca tanpa chown. Lakukan sekali:
MQ_UID=$(docker run --rm eclipse-mosquitto:2 id -u)
sudo chown -R "$MQ_UID":"$MQ_UID" infra/mosquitto/certs
sudo chmod 600 infra/mosquitto/certs/*.key
```

Hasil: `infra/mosquitto/certs/` berisi `ca.crt`, `server.crt`, `server.key` (SAN mencakup `mqtt-broker`, `localhost`, `127.0.0.1`, dan host publik). Sertifikat ini dipakai broker DAN dibagikan ke perangkat gelang sebagai CA trust.

## 4. Buat User MQTT (file `passwd`)

Password di-generate di HOST (di dalam container Alpine tidak ada `openssl`), dan mount diberi label `:z` agar SELinux AlmaLinux mengizinkan container menulis:

```bash
PW_ADMIN=$(openssl rand -hex 16)
PW_IOT=$(openssl rand -hex 16)      # -> jadi MQTT_PASSWORD di .env (langkah 5)
PW_API=$(openssl rand -hex 16)
PW_WEB=$(openssl rand -hex 16)

docker run --rm -v "$PWD/infra/mosquitto/config:/mosquitto/config:z" \
  -e PW_ADMIN="$PW_ADMIN" -e PW_IOT="$PW_IOT" -e PW_API="$PW_API" -e PW_WEB="$PW_WEB" \
  eclipse-mosquitto:2 sh -c '
    mosquitto_passwd -c -b /mosquitto/config/passwd admin "$PW_ADMIN" &&
    mosquitto_passwd -b /mosquitto/config/passwd iot_bridge "$PW_IOT" &&
    mosquitto_passwd -b /mosquitto/config/passwd api_gateway "$PW_API" &&
    mosquitto_passwd -b /mosquitto/config/passwd web_dashboard "$PW_WEB"
  '

# Samakan pemilik dengan user container Mosquitto (dari langkah 3)
MQ_UID=$(docker run --rm eclipse-mosquitto:2 id -u)
sudo chown "$MQ_UID":"$MQ_UID" infra/mosquitto/config/passwd

echo "iot_bridge password: $PW_IOT   # salin ke MQTT_PASSWORD di langkah 5"
```

**Opsional (perlu saat gateway BLE fisik dipasang):** tambah user `ble_gateway`
(ACL write-only, lihat `firmware/esp32-ble-gateway/README.md`). Jangan pakai
`-c` (recreate akan meng-ganti semua password di atas):

```bash
PW_BLE=$(openssl rand -hex 16)
docker run --rm -v "$PWD/infra/mosquitto/config:/mosquitto/config:z" \
  -e PW_BLE="$PW_BLE" \
  eclipse-mosquitto:2 sh -c '
    mosquitto_passwd -b /mosquitto/config/passwd ble_gateway "$PW_BLE"
  '
docker compose -f docker-compose.iot.yml restart mqtt-broker
echo "ble_gateway password: $PW_BLE   # isi MQTT_PASS di sketch ESP32"
```

> `docker compose exec mqtt-broker mosquitto_passwd ...` TIDAK bisa — mount
> `passwd` di container berlabel `:ro` → `Error: ... Read-only file system`.
> Tulis selalu lewat `docker run -v ...` dari host seperti di atas.

**Penting:** yang dipakai sebagai `MQTT_PASSWORD` (dan `-P` pada `mosquitto_pub`) adalah **plaintext** `PW_IOT` hasil echo di atas — BUKAN isi file `passwd` yang dimulai `$7$1000$...` (itu hash bcrypt; kalau dipakai sebagai password auth pasti gagal).

## 5. Konfigurasi iot-bridge `.env`

```bash
cd services/iot-bridge
cp .env.example .env
nano .env
```

Wajib diisi:

| Variabel | Nilai |
|---|---|
| `SUPABASE_URL` | Project Settings → API → Project URL (https://<ref>.supabase.co) |
| `SUPABASE_SERVICE_ROLE_KEY` | Settings → API → `service_role` secret — **WAJIB bentuk JWT lama** (`eyJ...` dua titik), BUKAN kunci baru `sb_secret_...`. Lihat catatan di bawah |
| `MQTT_PASSWORD` | Password user `iot_bridge` dari langkah 4 |
| `IOT_API_KEY` | Generate: `openssl rand -hex 32` (min. 32 karakter) |
| `SENTRY_DSN` | Boleh dikosongkan jika tidak pakai Sentry |

Biarkan default: `MQTT_BROKER`/`MQTT_PORT` di-override oleh compose (`mqtt-broker:8883`), `MQTT_USE_TLS=true`, `MQTT_CA_CERT_PATH=/certs/ca.crt`.

## 6. Jalankan Stack

```bash
cd ../..   # root repo
docker compose -f docker-compose.iot.yml up -d --build
```

## 7. Verifikasi

```bash
docker compose -f docker-compose.iot.yml ps          # kedua service "running (healthy)"
docker compose -f docker-compose.iot.yml logs -f mqtt-broker --tail=50

# Health bridge (butuh MQTT connected; 503 = MQTT belum connect)
curl -s http://localhost:8001/health

# Uji endpoint ingest telemetry dengan API key (schema wajib: device_id, battery_level, temperature, latitude, longitude)
curl -s -X POST http://localhost:8001/api/v1/iot/telemetry \
  -H "X-API-Key: <IOT_API_KEY>" -H "Content-Type: application/json" \
  -d '{"device_id":"HT-BRACELET-001","battery_level":85,"temperature":33.5,"latitude":21.422487,"longitude":39.826206}'

# Uji broker TLS dari luar (opsional, dari mesin lain)
# openssl s_client -connect IP_PUBLIK_VPS:8883 -CAfile ca.crt
```

Log bridge menampilkan `MQTT connected` dan pesan masuk ke Supabase table `location_history` / panic events bisa dicek via Supabase Dashboard → Table Editor.

## 8. Konfigurasi Perangkat Gelang / IoT

- **Broker:** `mqtt://IP_PUBLIK_VPS:8883` (TLS)
- **CA:** salin `infra/mosquitto/certs/ca.crt` ke perangkat/firmware (trust anchor)
- **Kredensial MQTT:** username/password per device (tambah via `mosquitto_passwd`, batasi topic lewat `acl.conf`)
- **Topic:** `hajjtrack/iot/telemetry`, `hajjtrack/iot/panic`, `hajjtrack/iot/heartbeat`
- Alternatif HTTP: `POST http://IP_PUBLIK_VPS:8001/api/v1/iot/{telemetry|panic}` dengan header `X-API-Key`.

### 8.1. Perangkat terdaftar (MAC BLE → Jamaah)

Sejak 2026-09-30, gateway berjalan di `http://103.247.9.185:8001` (health OK, MQTT connected). Dua gelang fisik terdaftar untuk akun demo:

| Gelang (MAC BLE, kirim sebagai `device_id`) | Jamaah |
|---|---|
| `d8:fc:92:96:22:45` | Jamaah 1 — Ahmad Fauzi (`jamaah1@hajjtrack.id`) |
| `d8:fc:92:96:24:8f` | Jamaah 2 — Siti Aminah (`jamaah2@hajjtrack.id`) |

> **Gelang BLE TIDAK bisa connect langsung ke broker** — ia hanya bicara
> Bluetooth radius ±10 m. Wajib ada perantara **BLE gateway (ESP32)** atau
> companion app. Firmware awal + panduan integrasi lengkap (buat user
> `ble_gateway`, CA, MODE_SCAN UUID, uji end-to-end, troubleshooting):
> **`firmware/esp32-ble-gateway/`**.
>
> **PERANGKAT ANDA = TUYA** (OUI `d8:fc:92` & `bc:35:1e` terdaftar atas Tuya
> Smart Inc.): gelang + gateway-nya mengirim ke **cloud Tuya**, bukan ke
> broker ini. Untuk perangkat Tuya bawaan-pabrikan, pakai adapter
> **`services/tuya-bridge/`** (poll DP SOS cloud Tuya → POST
> `/api/v1/iot/panic`) — jalur ESP32/MQTT langsung tidak diperlukan kecuali
> perangkat di-flashing custom firmware.

> **Jebakan case-sensitivity:** iot-bridge mencocokkan payload dengan
> `.eq("device_mac", device_id)` — exact match, jadi firmware HARUS mengirim
> MAC dalam bentuk yang sama persis dengan DB (huruf kecil, pemisah `:`).
> Kalau firmware mengirim format lain (huruf besar / tanpa separator /
> `D8FC92...`), telemetry dibuang dengan log `Device ... tidak terdaftar`.
> Migration `20260930000001_real_ble_mac_jamaah_1_2.sql` menyimpan MAC dalam
> bentuk huruf kecil di `iot_devices.device_mac` + `jamaah_profiles.ble_device_id`.
> Setelah itu, uji end-to-end:
>
> ```bash
> curl -s -X POST http://103.247.9.185:8001/api/v1/iot/telemetry \
>   -H "X-API-Key: $IOT_API_KEY" -H "Content-Type: application/json" \
>   -d '{"device_id":"d8:fc:92:96:22:45","battery_level":85,"temperature":33.5,"latitude":21.422487,"longitude":39.826206}'
> # lalu cek log bridge: harus "Telemetry tersimpan untuk device d8:fc:92:96:22:45"
> # (bukan WARN "tidak terdaftar")
> ```

## 9. Update & Rollback

```bash
# Update kode + rebuild
git pull
docker compose -f docker-compose.iot.yml up -d --build

# Lihat container lama
docker image ls hajjtrack/iot-bridge

# Rollback cepat (restart service saja)
docker compose -f docker-compose.iot.yml restart iot-bridge
```

## 10. Alternatif: Deploy via Coolify (GUI, AlmaLinux)

Coolify mendukung AlmaLinux, tapi Docker perlu dipasang manual lebih dulu (langkah 1 tetap wajib), lalu:

```bash
curl -fsSL https://coolify.io/install.sh | bash
```

Akses dashboard di `http://IP_PUBLIK_VPS:8000` (buat admin user saat setup first-run).

**Catatan penting untuk stack ini di Coolify:**

1. **Port non-HTTP.** MQTT 8883 bukan trafik web — di Coolify gunakan resource tipe **Docker Compose** (bukan aplikasi PHP/Node dengan proxy otomatis), lalu buka port 8883 & 8001 secara manual di firewall/cloud security group. Jangan andalkan proxy Traefik untuk MQTT; TLS-nya sudah ditangani Mosquitto sendiri (self-signed CA).
2. **Buat project → New Resource → Docker Compose**, isi compose dengan konten `docker-compose.iot.yml`. Build context `./services/iot-bridge` butuh repo di-mount/clone — cara paling simpel: connect repo GitHub `eka0789/HajjTrackEcosystem`, branch `master`, lalu di service `iot-bridge` arahkan build ke path tersebut (Coolify support compose dengan git source).
3. **File hasil generate langkah 3–5 (certs, passwd, .env)** tidak ikut di Git (sudah di-ignore). Untuk Coolify, taruh isi file-file itu sebagai **environment variables / secret** di UI Coolify, atau jalankan manual sekali via SSH ke host Coolify:
   ```bash
   git clone https://github.com/eka0789/HajjTrackEcosystem.git /opt/hajjtrack-secrets
   cd /opt/hajjtrack-secrets
   # jalankan langkah 3 & 4, lalu salin hasil ke path volume bind yang dipakai compose:
   #   /data/coolify/... atau sesuaikan mount volume di compose service
   ```
4. **Volume bind path.** Compose kita memakai path relatif (`./infra/...`) — di Coolify, ubah ke path absolut di host tempat Anda menaruh hasil generate (mis. `/opt/hajjtrack/infra/mosquitto/certs:/mosquitto/certs:ro`).
5. **Healthcheck & restart** otomatis dikelola Coolify; `depends_on: service_healthy` antar-service dalam satu compose tetap jalan.

**Rekomendasi jujur:** untuk stack sekecil ini (2 container, butuh TLS self-managed + port publik non-HTTP + file secret hasil generate skrip), jalur manual `docker compose up -d` (langkah 1–9) justru lebih simpel dan minim kustomisasi. Coolify baru layak dipakai jika Anda berencana menaruh banyak service lain di VPS yang sama (database, dashboard, dsb.) dan ingin satu dashboard + auto-redeploy dari GitHub.

## ⚠️ Keamanan

- **JANGAN commit** `infra/mosquitto/certs/*`, `infra/mosquitto/config/passwd`, dan `services/iot-bridge/.env` — sudah di `.gitignore`; file-file ini dibuat di VPS saja.
- `SUPABASE_SERVICE_ROLE_KEY` memberi akses penuh ke database — simpan hanya di `.env` VPS.
- Rotasi sertifikat: jalankan ulang langkah 3 sebelum 825 hari, lalu `docker compose restart mqtt-broker`.
- Bridge wajib **1 worker** (sudah di Dockerfile) — worker ganda menyebabkan pesan diproses dua kali.

## Troubleshooting

| Symptom | Kemungkinan penyebab |
|---|---|
| `mqtt-broker` unhealthy / `dependency failed to start` | Cek log: `docker compose -f docker-compose.iot.yml logs mqtt-broker`. `Unable to open ...` / `Permission denied` → owner file cert/passwd bukan user container (ulangi chown di langkah 3–4) atau mount `:z` belum ada (`git pull`). Path `infra/mosquitto/certs` berupa *directory kosong* → file belum di-generate / skrip dijalankan dari folder salah |
| `mosquitto_pub` auth gagal padahal user benar | `-P` diisi hash dari file `passwd` (`$7$...`) bukan plaintext `PW_IOT`; atau `MQTT_PASSWORD` di `.env` tidak sama dengan `PW_IOT` |
| WARN `The "..." variable is not set` saat `compose up` | Nilai di `.env` memuat karakter `$` (mis. hash password ter-paste) → Compose meng-expandsnya jadi string kosong. Solusi: gunakan plaintext hex (`openssl rand -hex 16`), jangan paste hash `$7$...` |
| Perubahan `.env` tidak berpengaruh | `docker compose restart` TIDAK memuat ulang env_file — jalankan `docker compose -f docker-compose.iot.yml up -d` (recreate) |
| `/health` 503 terus | iot-bridge gagal connect MQTT — cek error real: `docker inspect --format '{{json .State.Health}}' hajjtrack-iot-bridge \| python3 -m json.tool`; biasanya `MQTT_PASSWORD` beda dengan user `iot_bridge` di `passwd`, atau `ca.crt` tidak ter-mount |
| Bridge crash `BadDsn` / `/health` kosong | `SENTRY_DSN` di `.env` masih nilai template (non-kosong tapi tidak valid) → set `SENTRY_DSN=` (kosong) |
| Password `iot_bridge` diganti tapi tetap `not authorised` | Mosquitto hanya membaca ulang file `passwd` saat restart/SIGHUP → `docker compose -f docker-compose.iot.yml restart mqtt-broker` |
| Bridge `unhealthy` lalu restart loop | Supabase URL/key salah, atau broker belum ready |
| Log `Gagal inisialisasi Supabase client: Invalid API key` → `Supabase client tidak tersedia — telemetry dibuang` | `SUPABASE_SERVICE_ROLE_KEY` lolos cek "tidak kosong" tapi **bentuknya ditolak validasi format** di `create_client()` (supabase-py 2.5.1). Pemicu: (a) kunci **format baru `sb_secret_...`** — supabase-py lama hanya menerima JWT `eyJhbGci...` (regex butuh ≥2 segmen dipisah `.`), ambil yang lama di Dashboard → Settings → API → "Reveal in legacy API key section" (atau Secret Keys → kelola legacy JWT); (b) nilai ter-wrap kutip / ada spasi & CRLF ujung saat nano — tulis ulang tanpa kutip: `SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOi...`; (c) salah kolom (paste `sb_publishable_...` public key). Verifikasi cepat tanpa container: `docker compose -f docker-compose.iot.yml exec iot-bridge python -c "import os,re; v=os.getenv('SUPABASE_SERVICE_ROLE_KEY',''); print('format OK' if re.match(r'^[A-Za-z0-9-_=]+\\.[A-Za-z0-9-_=]+\\.?[A-Za-z0-9-_.+/=]*$', v) else 'FORMAT DITOLAK', '| prefix:', v[:12])"` → perbaiki `.env` lalu **recreate**: `docker compose -f docker-compose.iot.yml up -d` (bukan `restart`, env_file tidak dimuat ulang). Setelah klien terbentuk, log harus `Database client (Supabase) berhasil diinisialisasi.` dan telemetry muncul sebagai `Telemetry tersimpan untuk device ...` |
| Device gagal connect 8883 | Firewall/cloud security group belum membuka 8883; atau device tidak trust `ca.crt`; atau SAN cert tidak memuat IP/domain publik (ulangi langkah 3 dengan argumen yang benar) |
| `mqtt-broker` unhealthy | Port 8883 bentrok / config mount path salah (harus dari root repo) |
