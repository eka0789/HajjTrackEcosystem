# Deployment Guide — HajjTrack Ecosystem

Panduan deployment tiap komponen ke lingkungan produksi/staging. HajjTrack adalah monorepo multi-service: web-admin, api-gateway, iot-bridge, mobile (artifak distribusi), dengan dependensi eksternal Supabase & Mosquitto MQTT.

> Prasyarat: semua item Fase 0 & Fase 1 di [`production_readiness_checklist.md`](./production_readiness_checklist.md) sudah selesai sebelum deploy publik.

---

## 1. Topologi Deployment (Target Produksi)

```
Mobile (Play Store/App Store)
        │ HTTPS
Web Admin (Vercel) ──► API Gateway (VPS/Fly.io) ──► Supabase (Postgres + Auth)
                                  │
                          IoT Bridge (VPS) ──► Mosquitto MQTT ──► Gelang/HP
```

| Komponen | Target Host | Alasan |
|---|---|---|
| `apps/web-admin` | Vercel | Next.js SSR, global CDN |
| `services/api-gateway` | VPS / Fly.io / Railway | FastAPI, butuh koneksi MQTT |
| `services/iot-bridge` | VPS (dekat broker) | Latensi MQTT rendah |
| Mosquitto MQTT | VPS (atac managed broker) | - |
| Supabase | Supabase Cloud | Managed Postgres + Auth |
| Mobile | Play Store / App Store | Distribusi |

---

## 2. Prasyarat

- Domain + HTTPS (Let's Encrypt / Vercel auto).
- Supabase project production-tier (recommended) dengan PITR backup.
- VPS minimal 2 vCPU / 2GB RAM untuk gateway+bridge.
- Docker terinstall (untuk deployment containerized).

---

## 3. Deploy Web Admin (Vercel)

### 3.1 Via Dashboard
1. Import repo dari GitHub ke Vercel.
2. Set Root Directory: `apps/web-admin`.
3. Framework preset: **Next.js**.
4. Build command: `npm run build` (otomatis).
5. Environment Variables (lihat [`environment_variables.md`](./environment_variables.md) §2):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - (opsional) `SUPABASE_SERVICE_ROLE_KEY` untuk Server Actions admin
6. Deploy. Domain: `https://<project>.vercel.app` (atau custom domain).

### 3.2 Via CLI
```bash
cd apps/web-admin
npm i -g vercel
vercel            # preview
vercel --prod     # production
```

### 3.3 Post-deploy
- Test login flow.
- Verifikasi SSR session (route server-side).
- Cek security headers (CSP, HSTS) — target Fase 3.

---

## 4. Deploy API Gateway & IoT Bridge (VPS / Docker)

### 4.1 Dockerfile (target — buat jika belum ada)

`services/api-gateway/Dockerfile`:
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8001
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8001"]
```

`services/iot-bridge/Dockerfile` mirip, port `8000`.

### 4.2 Build & Run
```bash
cd services/api-gateway
docker build -t hajjtrack/api-gateway:latest .
docker run -d --name api-gateway \
  --env-file .env \
  -p 8001:8001 \
  --restart unless-stopped \
  hajjtrack/api-gateway:latest
```

### 4.3 Reverse Proxy (Nginx + HTTPS)
```nginx
server {
  server_name api.hajjtrack.id;
  location / {
    proxy_pass http://127.0.0.1:8001;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
  }
  listen 443 ssl;     # sertifikat via certbot
}
```

### 4.4 Process Manager (alternatif tanpa Docker)
```bash
pip install uvicorn
uvicorn main:app --host 0.0.0.0 --port 8001 --workers 4
# atau dengan systemd / supervisor untuk auto-restart
```

---

## 5. Deploy MQTT Broker (Mosquitto)

### 5.1 Install
```bash
sudo apt install mosquitto mosquitto-clients
```

### 5.2 Konfigurasi Produksi (`/etc/mosquitto/conf.d/hajjtrack.conf`)
```
listener 1883
allow_anonymous false
password_file /etc/mosquitto/passwd
```
```bash
sudo mosquitto_passwd -c /etc/mosquitto/passwd hajj
sudo systemctl restart mosquitto
```

### 5.3 TLS (target)
Gunakan listener 8883 dengan sertifikat (Let's Encrypt atau CA internal).

---

## 6. Deploy Mobile (Flutter)

### 6.1 Build
```bash
cd apps/mobile
# Android
flutter build apk --release --dart-define=API_BASE_URL=https://api.hajjtrack.id ...
flutter build appbundle --release    # untuk Play Store
# iOS
flutter build ipa --release          # untuk App Store Connect
```

### 6.2 Distribusi
- **Android:** Upload `.aab` ke Google Play Console.
- **iOS:** Upload via Xcode / `altool` ke App Store Connect.
- Untuk beta: Play Internal Testing / TestFlight.

### 6.3 Versi
Update `version: X.Y.Z+build` di `pubspec.yaml` per rilis. Lihat [`changelog.md`](./changelog.md).

---

## 7. CI/CD (Target — GitHub Actions)

`.github/workflows/deploy.yml` (kerangka):
```yaml
name: Deploy
on:
  push:
    branches: [master]
jobs:
  web-admin:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          working-directory: apps/web-admin
          vercel-args: '--prod'
  api-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with: { python-version: '3.11' }
      - run: pip install -r services/api-gateway/requirements.txt
      - run: pytest services/api-gateway
```

---

## 8. Checklist Pre-Release

- [ ] Semua env vars produksi ter-set di hosting (bukan di repo).
- [ ] HTTPS aktif untuk semua endpoint publik.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` baru (yang di-rotasi) digunakan.
- [ ] RLS aktif & ketat (Fase 1b).
- [ ] MQTT broker pakai auth + TLS.
- [ ] Backup Supabase PITR aktif.
- [ ] Health check `/health` merespons 200 di tiap service.
- [ ] Monitoring & alerting aktif ([`observability_logging.md`](./observability_logging.md)).
- [ ] Mobile `version` di-update, changelog ditulis.

---

## 9. Rollback

- **Web admin (Vercel):** pilih deployment sebelumnya di dashboard → Promote to Production.
- **API/bridge (Docker):** jalankan image versi sebelumnya (`hajjtrack/api-gateway:vN-1`).
- **DB:** Supabase point-in-time recovery ke timestamp sebelum insiden.
- **Mobile:** rollback via Play Console (active APK sebelumnya) / App Store (sebelumnya disetujui).

## 10. Catatan Environment

- Staging vs produksi: pisahkan project Supabase (dua project) agar data demo tidak campur.
- Jangan pernah pakai `service_role` key staging di produksi atau sebaliknya.
