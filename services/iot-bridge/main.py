"""
HajjTrack IoT Bridge - Main Application
Production-ready with security, monitoring, and TLS MQTT
"""

import logging
import sys
from contextlib import asynccontextmanager
from fastapi import FastAPI, BackgroundTasks, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field
import time
from secrets import compare_digest

from config import get_settings
from database import get_supabase_client
from mqtt_client import start_mqtt, stop_mqtt, publish_message, TOPIC_PANIC, TOPIC_TELEMETRY, is_connected

# Configure logging
settings = get_settings()

logging.basicConfig(
    level=settings.LOG_LEVEL,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s' if settings.LOG_FORMAT == 'text' else None,
    stream=sys.stdout
)

logger = logging.getLogger(__name__)

# Initialize Sentry if DSN is provided
if settings.SENTRY_DSN:
    try:
        import sentry_sdk
        sentry_sdk.init(
            dsn=settings.SENTRY_DSN,
            environment=settings.ENVIRONMENT,
            traces_sample_rate=1.0 if settings.ENVIRONMENT == "development" else 0.1,
        )
        logger.info("Sentry error tracking initialized")
    except ImportError:
        logger.warning("Sentry SDK not installed")


def verify_api_key(x_api_key: str = Header(...)):
    """Verify IoT API Key"""
    if not settings.IOT_API_KEY:
        raise HTTPException(status_code=503, detail="IoT API is not configured")
    if not compare_digest(x_api_key, settings.IOT_API_KEY):
        logger.warning("Invalid API key attempt")
        raise HTTPException(status_code=401, detail="Invalid API Key credentials")
    return x_api_key


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler"""
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    logger.info(f"Environment: {settings.ENVIRONMENT}")
    start_mqtt()
    yield
    logger.info(f"Shutting down {settings.APP_NAME}")
    stop_mqtt()


app = FastAPI(
    title=settings.APP_NAME,
    description="Microservice untuk menjembatani perangkat IoT (Gelang) dengan Sistem Inti via MQTT - Production Ready",
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT != "production" else None,
)

# Middlewares
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # IoT devices from various networks
    allow_credentials=False,
    allow_methods=["POST", "GET"],
    allow_headers=["X-API-Key", "Content-Type"],
)

app.add_middleware(GZipMiddleware, minimum_size=1000)


# Schemas
class PanicAlert(BaseModel):
    device_id: str = Field(..., min_length=1, max_length=100)
    jamaah_id: str = Field(..., min_length=1, max_length=100)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    # Opsional (DP Tuya "battery_percentage"): bila dikirim adapter, level
    # baterai gelang ikut diperbarui di iot_devices pada saat SOS.
    battery_level: int | None = Field(None, ge=0, le=100)


class BatteryStatus(BaseModel):
    """Status baterai gelang dari adapter cloud (tuya-bridge).

    Endpoint terpisah dari telemetry: gelang Tuya TIDAK punya GPS, jadi
    telemetry (yang mensyaratkan koordinat) tidak bisa dipakai. Update ini
    juga menandai last_seen_at sehingga connection status di dashboard
    (online/idle/offline) ikut akurat.
    """
    device_id: str = Field(..., min_length=1, max_length=100)
    battery_level: int = Field(..., ge=0, le=100)


class TelemetryData(BaseModel):
    device_id: str = Field(..., min_length=1, max_length=100)
    battery_level: int = Field(..., ge=0, le=100)
    temperature: float = Field(..., ge=-50, le=100)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


@app.get("/", tags=["Health"])
def read_root():
    """Root endpoint"""
    return {
        "message": f"{settings.APP_NAME} is running",
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT
    }


@app.get("/health", tags=["Health"])
def health_check():
    """Comprehensive health check"""
    mqtt_status = "connected" if is_connected() else "disconnected"
    
    health = {
        "status": "healthy" if mqtt_status == "connected" else "degraded",
        "service": "iot-bridge",
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "checks": {
            "api": "ok",
            "mqtt": mqtt_status
        }
    }
    
    status_code = 200 if health["status"] == "healthy" else 503

    # 503 saat degraded WAJIB benar-benar dikirim — healthcheck compose
    # mengandalkannya untuk menandai container unhealthy.
    return JSONResponse(content=health, status_code=status_code)


def _persist_panic_incident(alert: "PanicAlert"):
    """
    Simpan insiden SOS gelang secara SINKRON ke tabel `incidents`.

    Source of truth-nya DB, bukan MQTT: bila broker sedang mati pun SOS gelang
    tetap tercatat (setara dengan desain durable di api-gateway untuk SOS app).
    Mengembalikan (incident_id, jamaah_id, tenant_id); ketiganya boleh None.
    """
    supabase = get_supabase_client()
    if not supabase:
        logger.error("Supabase client tidak tersedia — insiden SOS gelang tidak bisa disimpan sinkron")
        return None, alert.jamaah_id, None

    jamaah_id = alert.jamaah_id
    tenant_id = None
    device_row = None
    try:
        res = (
            supabase.table("iot_devices")
            .select("id, jamaah_id, tenant_id")
            .eq("device_mac", alert.device_id)
            .limit(1)
            .execute()
        )
        device_row = res.data[0] if res.data else None
    except Exception:
        logger.warning("Lookup device %s gagal", alert.device_id, exc_info=True)

    if device_row:
        # Identitas dari device registry lebih otoritatif daripada payload firmware
        jamaah_id = device_row.get("jamaah_id") or jamaah_id
        tenant_id = device_row.get("tenant_id")

    if not jamaah_id:
        logger.error("SOS gelang %s tanpa jamaah_id — insiden tidak disimpan", alert.device_id)
        return None, None, tenant_id

    incident_id = None
    try:
        res = supabase.table("incidents").insert({
            "jamaah_id": jamaah_id,
            "tenant_id": tenant_id,
            "jenis": "panic",
            "status": "open",
            # SOS gelang TERPISAH dari SOS aplikasi mobile (source='mobile')
            "source": "wearable",
            "deskripsi": "SOS dari gelang HajjCare-Link",
            "lokasi_lat": alert.latitude,
            "lokasi_lng": alert.longitude,
        }).execute()
        incident = (res.data or [None])[0]
        incident_id = incident.get("id") if incident else None
        if not incident_id:
            logger.error("Insert insiden SOS gelang mengembalikan baris kosong")
    except Exception:
        logger.exception("Insert insiden SOS gelang gagal untuk %s", alert.device_id)

    # Tandai GELANG panic — sinkron, tidak bergantung pada ketersediaan MQTT.
    if device_row:
        # Baterai dari DP Tuya (opsional): sekalian update agar dashboard
        # menampilkan level baterai terkini pada saat insiden SOS.
        device_update: dict = {"is_panic": True}
        if alert.battery_level is not None:
            device_update["battery_level"] = alert.battery_level
            device_update["last_seen_at"] = time.strftime(
                "%Y-%m-%dT%H:%M:%S+00:00", time.gmtime()
            )
        try:
            supabase.table("iot_devices").update(device_update).eq("device_mac", alert.device_id).execute()
        except Exception:
            logger.warning("Set is_panic gagal untuk %s", alert.device_id, exc_info=True)

    return incident_id, jamaah_id, tenant_id


@app.post("/api/v1/iot/panic", dependencies=[Depends(verify_api_key)], tags=["IoT"])
def trigger_panic(alert: PanicAlert):
    """
    Tombol SOS GELANG (wearable) — jalur terpisah dari tombol SOS aplikasi
    mobile, yang masuk lewat api-gateway dengan JWT.

    Durable by design: insiden di-insert SINKRON dulu sebagai source of truth,
    lalu event MQTT dibroadcast sebagai pelengkap notifikasi Command Center.
    Gagal publish tidak menghapus SOS (sudah ada di `incidents`).
    """
    try:
        incident_id, jamaah_id, tenant_id = _persist_panic_incident(alert)

        payload = {
            "event": "panic_button_pressed",
            "source": "wearable",
            "device_id": alert.device_id,
            "jamaah_id": jamaah_id,
            "tenant_id": tenant_id,
            # None bila insert sinkron gagal — konsumen MQTT jadi fallback insert
            "incident_id": incident_id,
            "location": {"lat": alert.latitude, "lng": alert.longitude},
            # int bila adapter mengirim DP battery_percentage; None bila tidak
            "battery": alert.battery_level,
            "timestamp": int(time.time())
        }

        published = bool(publish_message(TOPIC_PANIC, payload, qos=2))  # QoS 2 for critical alerts

        if incident_id or published:
            if not incident_id:
                logger.warning(
                    "Insiden SOS gelang %s belum tersimpan sinkron — mengandalkan konsumen MQTT",
                    alert.device_id,
                )
            if not published:
                logger.error(
                    "MQTT publish gagal — SOS gelang tetap tersimpan sebagai insiden %s",
                    incident_id,
                )
            logger.info(
                "SOS gelang %s tercatat (incident=%s, mqtt=%s)",
                alert.device_id, incident_id, published,
            )
            return {
                "status": "success",
                "message": "Panic alert recorded",
                "device_id": alert.device_id,
                "incident_id": incident_id,
                "persisted": incident_id is not None,
                "mqtt_delivered": published,
            }

        raise HTTPException(status_code=503, detail="Failed to persist and publish SOS from wearable")

    except HTTPException:
        # 503 yang dirancang di atas TIDAK boleh ditelan handler umum
        raise
    except Exception as e:
        logger.error(f"Error processing panic alert: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@app.post("/api/v1/iot/telemetry", dependencies=[Depends(verify_api_key)], tags=["IoT"])
def send_telemetry(data: TelemetryData):
    """
    Send telemetry data from IoT device
    Publishes telemetry to MQTT broker
    """
    try:
        payload = {
            "event": "telemetry_update",
            "device_id": data.device_id,
            "battery": data.battery_level,
            "temp": data.temperature,
            "location": {"lat": data.latitude, "lng": data.longitude},
            "timestamp": int(time.time())
        }
        
        success = publish_message(TOPIC_TELEMETRY, payload, qos=1)

        if success:
            return {
                "status": "success",
                "message": "Telemetry broadcasted to MQTT broker"
            }
        else:
            raise HTTPException(status_code=503, detail="Failed to publish telemetry to MQTT broker")

    except HTTPException:
        # 503 yang dirancang di atas TIDAK boleh ditelan handler umum
        raise
    except Exception as e:
        logger.error(f"Error processing telemetry: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")


@app.post("/api/v1/iot/battery", dependencies=[Depends(verify_api_key)], tags=["IoT"])
def update_battery(data: BatteryStatus):
    """
    Update level baterai gelang dari adapter cloud (tuya-bridge).

    Gelang Tuya tidak memiliki GPS, sehingga endpoint telemetry (yang
    mensyaratkan koordinat) tidak dapat dipakai. Endpoint ini langsung
    memperbarui `iot_devices.battery_level` + `last_seen_at` secara SINKRON
    (tanpa MQTT) — jalur ini yang membuat kolom baterai dashboard hidup dari
    perangkat asli. Tidak menyentuh last_lat/last_lng milik jalur mobile.
    """
    supabase = get_supabase_client()
    if not supabase:
        raise HTTPException(status_code=503, detail="Supabase client is not available")

    try:
        res = (
            supabase.table("iot_devices")
            .update({
                "battery_level": data.battery_level,
                "last_seen_at": time.strftime("%Y-%m-%dT%H:%M:%S+00:00", time.gmtime()),
            })
            .eq("device_mac", data.device_id)
            .execute()
        )
        updated = bool(res.data)
        if not updated:
            # MAC belum terdaftar (contoh: migration 20260930000001 belum jalan)
            logger.warning("Baterai device %s tidak tersimpan — device tidak dikenal", data.device_id)
            raise HTTPException(status_code=404, detail=f"Unknown device {data.device_id}")
        logger.info("Baterai %s = %d%%", data.device_id, data.battery_level)
        return {"status": "success", "device_id": data.device_id, "battery_level": data.battery_level}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating battery for {data.device_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error")
