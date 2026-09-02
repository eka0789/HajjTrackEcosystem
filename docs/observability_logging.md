# Observability & Logging — HajjTrack Ecosystem

Pedoman logging, monitoring, metrik, dan alerting untuk menjaga reliability layanan — terutama flow kritis: **SOS/Panic Button** dan **tracking real-time** yang harus selalu tersedia selama musim haji.

> Status: 🟡 belum diimplementasikan. Ini adalah target Fase 4 di [`production_readiness_checklist.md`](./production_readiness_checklist.md).

---

## 1. Tiga Pilar Observability

1. **Logs** — kejadian diskrit (request, error, event MQTT).
2. **Metrics** — angka agregat (latency, throughput, error rate).
3. **Traces** — alur request lintas service (opsional, target lanjutan).

## 2. Logging

### 2.1 Format Terstruktur (JSON)
Semua log service backend dalam JSON agar mudah diparse:

```json
{
  "ts": "2026-07-20T08:00:00Z",
  "level": "info",
  "service": "api-gateway",
  "event": "request",
  "method": "POST",
  "path": "/api/v1/iot/panic",
  "status": 202,
  "duration_ms": 42,
  "tenant_id": "uuid",
  "request_id": "req-abc"
}
```

### 2.2 Level Log
| Level | Penggunaan |
|---|---|
| ERROR | Exception, operasi gagal, panic tidak tersimpan |
| WARN | Retry, fallback, degradasi (MQTT disconnect lalu reconnect) |
| INFO | Request normal, event bisnis (incident dibuat/resolved) |
| DEBUG | Diagnostik, **nonaktif** di produksi |

### 2.3 Yang Wajib & Yang Dilarang Dicatat
✅ Catat: `request_id`, `tenant_id`, `jamaah_id` (hashed bila perlu), `event`, `status`, `duration_ms`.

❌ Jangan catat: `service_role` key, JWT, password, NIK lengkap, lokasi presisi dalam log raw (cukup `lat/lng` dibulatkan bila untuk audit).

### 2.4 Implementasi (target)
- FastAPI middleware inject `request_id` + log setiap request.
- Python: `structlog` atau `logging` + JSON formatter.
- Next.js: `pino` atau Vercel platform logs.

## 3. Metrik Kunci

### 3.1 API Gateway
| Metrik | Tipe | Target |
|---|---|---|
| `http_requests_total` | counter | - |
| `http_request_duration_seconds` | histogram | p95 < 300ms |
| `http_errors_total{status=5xx}` | counter | < 0.5% |
| `auth_login_total` | counter | - |

### 3.2 IoT Bridge
| Metrik | Tipe | Target |
|---|---|---|
| `mqtt_messages_received_total` | counter | - |
| `panic_events_total` | counter | alert bila spike anomali (spam) |
| `telemetry_ingest_duration_seconds` | histogram | p95 < 100ms |
| `mqtt_disconnect_total` | counter | alert bila naik |
| `device_offline_count` | gauge | - |

### 3.3 Web Admin / Mobile (produk)
- Web vitals (LCP, INP, CLS) via Vercel Analytics.
- Crash-free sessions (mobile, via Sentry/Crashlytics target).

## 4. Health Check

Endpoint `/health` (sudah ada di kedua service) **targetnya** memeriksa dependensi:

```json
{
  "status": "ok",
  "checks": {
    "database": "ok",
    "mqtt": "ok"
  },
  "ts": "2026-07-20T08:00:00Z"
}
```
- HTTP 200 bila semua ok; 503 bila ada dependensi down.

## 5. Monitoring & Alerting

### 5.1 Tooling (rekomendasi)
- **Uptime:** UptimeRobot / Better Stack → ping `/health` tiap 30s.
- **Error tracking:** Sentry (web-admin, api-gateway, mobile).
- **Metrics:** Prometheus + Grafana (self-host) atau hosted (Grafana Cloud free tier).

### 5.2 Aturan Alert Minimum
| Kondisi | Severity | Channel |
|---|---|---|
| `/health` non-200 > 1 menit | Critical | Pager / SMS |
| Error rate 5xx > 2% selama 5 menit | High | Slack |
| MQTT disconnect > 3x dalam 10 menit | High | Slack |
| Panic event tidak tersimpan ke DB | Critical | Pager |
| Cert TLS expiry < 14 hari | Medium | Slack |

## 6. Runbook Singkat (Insiden Umum)

### 6.1 Panic button tidak ter-record
1. Cek log iot-bridge `panic_events_total` vs insert DB.
2. Verifikasi MQTT broker up (`/health` → mqtt).
3. Cek `SUPABASE_SERVICE_ROLE_KEY` valid.
4. Bila MQTT down: broker restart, pesan di-buffer lokal gateway (offline mode, lihat [`risk_mitigation_plan.md`](./risk_mitigation_plan.md)).

### 6.2 Latency API tinggi
1. Cek `http_request_duration_seconds` per endpoint.
2. Inspeksi query lambat di Supabase → slow query log.
3. Cek apakah RLS policy menyebabkan seq scan (tambah index).

### 6.3 Banyak device offline
1. Cek `device_offline_count` trend.
2. Bila massal → kemungkinan gateway/bus offline (bukan perangkat).
3. Lihat [`field_operational_sop.md`](./field_operational_sop.md) & `risk_mitigation_plan.md` skenario blank-spot.

## 7. Retensi & Privacy Log

- Retensi log: 30 hari hot, 90 hari cold (audit).
- Log yang memuat identifier jamaah: akses terbatas, sesuai UU PDP (lihat [`data_privacy_security.md`](./data_privacy_security.md)).
- Jangan simpan lokasi presisi dalam log lebih lama dari kebutuhan operasional.

## 8. Dashboards Target

1. **Ops Dashboard (KBIH):** incident aktif, device offline, panic hari ini.
2. **SRE Dashboard:** latency, error rate, MQTT throughput, uptime.
3. **Business Dashboard:** jumlah jamaah aktif, checklist completion, modul manasik.

Dashboard #1 sebagian sudah ada di Command Center (web-admin: MapPreview, AutoRefresh).
