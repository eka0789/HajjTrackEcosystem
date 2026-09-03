# Deploy IoT Bridge ke Oracle Cloud Always Free (Production)

Panduan ini menjelaskan langkah demi langkah menempatkan **MQTT Broker** dan
**IoT Bridge** di VM Oracle Cloud Always Free sehingga siap dipakai production
oleh perangkat IoT / aplikasi.

Arsitektur akhir:

```
Gelang / IoT device  ──TLS 8883──▶  MQTT Broker (Mosquitto)  ◀──TLS──  IoT Bridge
         │                                   (VM Oracle)                    │
         └──HTTP 8001 /telemetry──▶  IoT Bridge  ──publish──▶  MQTT Broker   │
                                                                             │
  Flutter app ──HTTPS──▶ api-gateway (Vercel)   (opsional publish ke broker)
```

File yang dipakai:

| File | Fungsi |
|---|---|
| `docker-compose.iot.yml` | Stack broker + iot-bridge (dijalankan di VM) |
| `services/iot-bridge/` | Source code iot-bridge (build context Docker) |
| `infra/mosquitto/` | Konfigurasi & sertifikat broker |
| `infra/mosquitto/scripts/generate-mqtt-certs-production.sh` | Generate sertifikat TLS (SAN internal + publik) |
| `infra/mosquitto/scripts/create-mqtt-users.sh` | Membuat user MQTT (admin, iot_bridge, api_gateway, web_dashboard) |
| `services/iot-bridge/.env` | Secret iot-bridge (dibuat di VM, JANGAN di-commit) |

---

## Langkah 1 — Buat VM di Oracle Cloud

1. Login ke [Oracle Cloud Console](https://cloud.oracle.com).
2. Menu **Compute → Instances → Create instance**.
3. Isi:
   - **Name**: `hajjtrack-iot`
   - **Placement**: biarkan default (pastikan region yang tersedia kapasitas *Always Free*; jika form A1 tidak tersedia, ganti region lalu coba lagi).
   - **Image**: pilih **Canonical Ubuntu 22.04** (atau 24.04) — default sudah bagus.
   - **Shape**: klik *Change shape* → centang **`VM.Standard.A1.Flex`** (Ampere ARM, Always Free). Untuk broker + bridge cukup **1 OCPU / 6 GB RAM** (maksimal free 4 OCPU / 24 GB).
   - **Networking**: biarkan VCN & subnet default (public subnet).
   - **Add SSH keys**: pilih *Paste public keys*. Dari komputer Anda (Git Bash):
     ```bash
     ssh-keygen -t ed25519 -f ~/.ssh/hajjtrack_oracle -C "hajjtrack-oracle"
     cat ~/.ssh/hajjtrack_oracle.pub
     ```
     Tempel isi `hajjtrack_oracle.pub` ke form.
   - **Boot volume**: biarkan default (volume boot ~47 GB masih dalam kuota free).
4. Klik **Create**. Catat **Public IP address** instance (contoh `150.xxx.xxx.xxx`).

> 💡 Agar IP tidak berubah saat instance di-restart, sebaiknya buat **Reserved
> Public IP** dan attach ke instance (Networking → IP management → Reserved
> public IPs). Biaya: gratis selama instance aktif.

---

## Langkah 2 — Buka port di Oracle (Security List)

1. Menu **Networking → Virtual cloud networks** → klik VCN default → **Security Lists** → klik *Default Security List*.
2. Klik **Add Ingress Rules**, tambahkan:
   | Source Type | Source CIDR | IP Protocol | Destination Port |
   |---|---|---|---|
   | CIDR | `0.0.0.0/0` | TCP | `8883` |
   | CIDR | `0.0.0.0/0` (atau IP kantor saja) | TCP | `8001` (hanya jika device HTTP ingest) |
3. Port `22` (SSH) sudah terbuka default. Pastikan route `0.0.0.0/0 → Internet Gateway` ada di Route Table (default sudah ada).

---

## Langkah 3 — SSH ke VM & Install Docker

Dari komputer Anda (Git Bash):

```bash
ssh -i ~/.ssh/hajjtrack_oracle ubuntu@<PUBLIC_IP>
```

Lalu di dalam VM:

```bash
# Update sistem
sudo apt-get update && sudo apt-get upgrade -y

# Install Docker Engine + Compose plugin
curl -fsSL https://get.docker.com | sudo sh

# Izinkan user ubuntu memakai docker tanpa sudo
sudo usermod -aG docker $USER

# Aktifkan (perlu logout/login ulang agar grup docker aktif)
sudo systemctl enable --now docker
```

Keluar dari SSH lalu masuk lagi (agar grup `docker` aktif):

```bash
exit
ssh -i ~/.ssh/hajjtrack_oracle ubuntu@<PUBLIC_IP>
docker --version
docker compose version     # pastikan compose plugin terpasang
```

---

## Langkah 4 — Salin file proyek ke VM

Di komputer Anda, dari folder repo `HajjTrackEcosystem`, jalankan:

```bash
# Buat folder tujuan dulu di VM (via ssh)
ssh -i ~/.ssh/hajjtrack_oracle ubuntu@<PUBLIC_IP> "mkdir -p ~/hajjtrack-iot"

# Salin file & folder yang dibutuhkan (dari folder repo Anda di Windows/Git Bash)
scp -i ~/.ssh/hajjtrack_oracle docker-compose.iot.yml ubuntu@<PUBLIC_IP>:~/hajjtrack-iot/
scp -i ~/.ssh/hajjtrack_oracle -r infra/mosquitto ubuntu@<PUBLIC_IP>:~/hajjtrack-iot/infra/
scp -i ~/.ssh/hajjtrack_oracle -r services/iot-bridge ubuntu@<PUBLIC_IP>:~/hajjtrack-iot/services/
```

> ⚠️ Folder `services/iot-bridge` di komputer lokal biasanya berisi `.env`
> dengan secret. Jangan ikut tersalin — hapus di VM:
> ```bash
> ssh -i ~/.ssh/hajjtrack_oracle ubuntu@<PUBLIC_IP> "rm -f ~/hajjtrack-iot/services/iot-bridge/.env"
> ```

Verifikasi struktur di VM:

```bash
cd ~/hajjtrack-iot && find . -maxdepth 3 -not -path '*/.*' | sort
```

Harus terlihat:

```
./docker-compose.iot.yml
./infra/mosquitto/config/...
./infra/mosquitto/scripts/...
./services/iot-bridge/...
```

---

## Langkah 5 — Generate sertifikat TLS broker

Sertifikat dibuat **di VM** agar ikut SAN untuk hostname internal `mqtt-broker`
dan IP/domain publik (koneksi TLS dari perangkat luar tidak gagal cek hostname).

```bash
cd ~/hajjtrack-iot/infra/mosquitto/scripts

# Ganti <PUBLIC_IP> dengan IP publik VM Anda (atau domain, mis. mqtt.hajjtrack.id)
bash generate-mqtt-certs-production.sh <PUBLIC_IP>
```

Hasil: file `ca.crt`, `server.crt`, `server.key`, `client.*` di
`infra/mosquitto/certs/`. Di akhir skrip akan tampil daftar SAN — pastikan
memuat `DNS:mqtt-broker` dan `IP:<PUBLIC_IP>`.

---

## Langkah 6 — Buat user MQTT

Install utilitas `mosquitto_passwd` lalu jalankan skrip pembuat user:

```bash
sudo apt-get install -y mosquitto-clients

cd ~/hajjtrack-iot/infra/mosquitto/scripts
bash create-mqtt-users.sh
```

Skrip akan meminta password untuk 4 user: `admin`, `iot_bridge`,
`api_gateway`, `web_dashboard`.

> 🔐 **Catat password `iot_bridge`** — akan dipakai di `.env` iot-bridge
> (variabel `MQTT_PASSWORD`). Password `api_gateway` dicatat untuk opsi
> menghubungkan api-gateway Vercel (Langkah 10).

Cek file passwd sudah terbentuk:

```bash
ls -l ../config/passwd
```

---

## Langkah 7 — Buat file `.env` iot-bridge

Buat file baru di VM:

```bash
cd ~/hajjtrack-iot
nano services/iot-bridge/.env
```

Isi (nilai sebenarnya ambil dari `.env` lokal Anda / Supabase dashboard):

```bash
# ==========================================
# HajjTrack IoT Bridge - PRODUCTION (Oracle VM)
# ==========================================
ENVIRONMENT=production
DEBUG=false

# Supabase (sama dengan yang dipakai api-gateway / web-admin)
SUPABASE_URL=https://ipfdysxzlcdbbmqlkbgp.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service_role_key_anda>

# MQTT — MQTT_BROKER & MQTT_PORT di-override oleh docker-compose (mqtt-broker:8883)
MQTT_BROKER=mqtt-broker
MQTT_PORT=8883
MQTT_USERNAME=iot_bridge
MQTT_PASSWORD=<password_user_iot_bridge_dari_Langkah_6>
MQTT_USE_TLS=true
MQTT_CA_CERT_PATH=/certs/ca.crt

# IoT API Key (minimal 32 karakter) - dipakai device sebagai header X-API-Key
# Generate: openssl rand -hex 32
IOT_API_KEY=<buat_32_karakter_atau_lebih>

# Logging
LOG_LEVEL=INFO
LOG_FORMAT=json

# Monitoring (opsional, kosongkan jika tidak pakai Sentry)
SENTRY_DSN=
```

Simpan: `Ctrl+O`, `Enter`, `Ctrl+X`.

---

## Langkah 8 — Jalankan stack

```bash
cd ~/hajjtrack-iot
docker compose -f docker-compose.iot.yml up -d --build
```

Periksa status:

```bash
docker compose -f docker-compose.iot.yml ps
```

Keduanya harus berstatus `Up` dan `(healthy)`.

Lihat log (pastikan MQTT client connect, TLS aktif):

```bash
docker logs -f hajjtrack-iot-bridge
# Harus tampil: "Connected to MQTT broker at mqtt-broker:8883"
```

---

## Langkah 9 — Verifikasi production

### a. Health endpoint (dari VM)

```bash
curl -s http://localhost:8001/health
```

Harus mengembalikan:

```json
{"status":"healthy","service":"iot-bridge","version":"1.0.0","environment":"production","checks":{"api":"ok","mqtt":"connected"}}
```

Jika `"mqtt":"disconnected"` dan status `degraded` (HTTP 503), periksa Langkah
Troubleshooting di bawah.

### b. Uji koneksi MQTT dari luar (komputer Anda)

Uji bahwa perangkat di internet bisa connect TLS 8883. Di komputer lokal:

```bash
pip install paho-mqtt
python - <<'PY'
import paho.mqtt.client as mqtt
PUBLIC_IP = "<PUBLIC_IP>"

def on_connect(client, userdata, flags, rc, props=None):
    print("rc:", rc)  # 0 = sukses
    client.disconnect()

c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
c.on_connect = on_connect
c.tls_set(ca_certs="ca.crt")            # pakai ca.crt yang digenerate di VM
c.username_pw_set("admin", "<password_admin>")
c.connect(PUBLIC_IP, 8883, 60)
c.loop_forever(timeout=10)
PY
```

Ambil `ca.crt` dari VM bila perlu:
`scp -i ~/.ssh/hajjtrack_oracle ubuntu@<PUBLIC_IP>:~/hajjtrack-iot/infra/mosquitto/certs/ca.crt .`

Output `rc: 0` = perangkat bisa connect. `rc: 5` = password salah.

### c. Uji HTTP ingest iot-bridge dari luar

```bash
curl -s -X POST https://<PUBLIC_IP>:8001/api/v1/iot/telemetry \
  -H "Content-Type: application/json" \
  -H "X-API-Key: <IOT_API_KEY>" \
  -k \
  -d '{"device_id":"test-dev","battery_level":80,"temperature":25.0,"latitude":21.3891,"longitude":39.8579}'
```

> Endpoint HTTP iot-bridge tidak memakai TLS sendiri (di belakang docker).
> Untuk akses luar sebaiknya pasang reverse-proxy (Caddy/Nginx) + domain + TLS,
> atau batasi source IP di Security List. Prioritas koneksi perangkat adalah
> MQTT (8883) yang memang sudah TLS.

---

## Langkah 10 (opsional) — Hubungkan api-gateway Vercel ke broker

Supaya `POST /api/v1/iot/panic` di api-gateway (Vercel) benar-benar
mempublish ke broker, tambahkan env berikut di project Vercel `hajjtrack-api-gateway`
(Production):

```
MQTT_BROKER=<PUBLIC_IP_atau_domain>
MQTT_PORT=8883
MQTT_USERNAME=api_gateway
MQTT_PASSWORD=<password_api_gateway_dari_Langkah_6>
MQTT_USE_TLS=true
```

⚠️ **Penting:** kode api-gateway (`routers/iot.py`) memanggil paho dengan
`tls={}` yang memakai CA publik sistem, **bukan** CA self-signed Anda. Agar TLS
dari Vercel berhasil, broker harus memakai sertifikat dari CA publik
(mis. Let's Encrypt) dan diakses via domain — bukan IP + self-signed.
Alternatif lain tanpa sertifikat publik: set `MQTT_USE_TLS=false` dan buka
port `1883` plaintext (tidak disarankan untuk production). Tanpa env di atas,
endpoint tetap berjalan dan mengembalikan sukses, hanya publish MQTT-nya yang
di-skip (perilaku aman saat ini).

---

## Langkah 11 — Hardening & perawatan

```bash
# Firewall dasar (belum ada UFW di Oracle default - Security List sudah cukup,
# tapi UFW menambah proteksi di level OS)
sudo ufw allow 22/tcp
sudo ufw allow 8883/tcp
sudo ufw allow 8001/tcp   # hanya jika HTTP ingest dipakai dari luar
sudo ufw enable
```

Rutinitas:

- **Backup**: `docker compose -f docker-compose.iot.yml down` lalu backup folder
  `infra/mosquitto/certs`, `infra/mosquitto/config/passwd`, volume `mosquitto-data`.
- **Update image**: `docker compose -f docker-compose.iot.yml pull && docker compose -f docker-compose.iot.yml up -d`
- Pantau log: `docker logs hajjtrack-mqtt`, `docker logs hajjtrack-iot-bridge`.
- Rotasi image secara berkala: Mosquitto, Ubuntu.

---

## Troubleshooting

| Gejala | Kemungkinan & solusi |
|---|---|
| `iot-bridge` unhealthy / `mqtt disconnected` | Password `MQTT_PASSWORD` di `.env` tidak sama dengan user `iot_bridge` di `passwd`. Jalankan ulang `create-mqtt-users.sh` atau perbaiki `.env`. |
| Log: `Failed to connect ... not authorized (rc 5)` | User/password MQTT salah, atau ACL menolak. |
| Log: `Connection refused - server unavailable` | Broker belum siap. `depends_on` sudah menunggu healthy; cek `docker logs hajjtrack-mqtt`. |
| TLS error saat uji dari luar | Sertifikat `ca.crt` salah/expired, atau SAN server tidak memuat IP/domain publik — generate ulang dengan argumen IP/domain. |
| Broker restart terus / `passwd` not found | Pastikan Langkah 6 selesai (file `infra/mosquitto/config/passwd` ada) sebelum `up`. |
| A1 shape tidak tersedia | Ganti region Oracle (mis. ap-singapore, ap-mumbai, eu-frankfurt) lalu buat ulang instance. |
| Health broker pakai `mosquitto_sub` gagal karena auth | Compose ini sengaja memakai cek TCP `/dev/tcp`, bukan subscribe anonim, jadi tidak terpengaruh `allow_anonymous false`. |
