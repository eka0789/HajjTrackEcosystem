import json
import logging
import os
from datetime import datetime
from typing import Optional
import paho.mqtt.publish as publish
from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends, Request
from pydantic import BaseModel, Field, model_validator
from dependencies.auth import get_current_user, UserSchema
from dependencies.database import supabase_client
from dependencies.ratelimit import limiter

router = APIRouter(
    prefix="/api/v1/iot",
    tags=["IoT & Safety"]
)

logger = logging.getLogger("API-Gateway-IoT")

MQTT_BROKER = os.getenv("MQTT_BROKER", "")
MQTT_PORT = int(os.getenv("MQTT_PORT", "8883"))
MQTT_USERNAME = os.getenv("MQTT_USERNAME", "")
MQTT_PASSWORD = os.getenv("MQTT_PASSWORD", "")
MQTT_USE_TLS = os.getenv("MQTT_USE_TLS", "true").lower() in ("true", "1", "yes")
TOPIC_PANIC = os.getenv("MQTT_TOPIC_PANIC", "hajjtrack/iot/panic")
TOPIC_TELEMETRY = os.getenv("MQTT_TOPIC_TELEMETRY", "hajjtrack/iot/telemetry")

class PanicRequest(BaseModel):
    device_id: str
    # Koordinat OPSIONAL — SOS darurat tidak boleh diblokir oleh GPS yang
    # gagal/ditolak pengguna. Null disimpan apa adanya di `lokasi_lat/lng`.
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    lokasi_nama: Optional[str] = Field(default=None, max_length=255)
    deskripsi: Optional[str] = Field(default=None, max_length=500)

    @model_validator(mode="after")
    def _coords_must_be_complete(self):
        # Boleh tidak dikirim sama sekali (GPS gagal), tapi tidak boleh
        # setengah setengah — lokasi parsial menyesatkan petugas.
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("latitude dan longitude harus dikirim bersamaan")
        return self

class TelemetryRequest(BaseModel):
    device_id: str
    timestamp: str
    location: dict = Field(..., description="Location data with lat, lng, accuracy, altitude, speed")
    battery: dict = Field(..., description="Battery data with level and is_charging")
    vitals: Optional[dict] = Field(default=None, description="Optional vitals: heart_rate, steps")
    device_info: Optional[dict] = Field(default=None, description="Device metadata: model, app_version, is_gateway")

def publish_panic_mqtt(payload: dict):
    if not all((MQTT_BROKER, MQTT_USERNAME, MQTT_PASSWORD)):
        logger.error("MQTT secure configuration is incomplete")
        return
    try:
        publish.single(
            TOPIC_PANIC,
            payload=json.dumps(payload),
            hostname=MQTT_BROKER,
            port=MQTT_PORT,
            auth={"username": MQTT_USERNAME, "password": MQTT_PASSWORD},
            tls={} if MQTT_USE_TLS else None
        )
        logger.info("Panic event published for device %s", payload["device_id"])
    except Exception:
        logger.exception("Failed to publish panic event")

def publish_telemetry_mqtt(payload: dict):
    """Publish telemetry to MQTT broker"""
    if not all((MQTT_BROKER, MQTT_USERNAME, MQTT_PASSWORD)):
        logger.warning("MQTT configuration incomplete, skipping MQTT publish")
        return
    try:
        publish.single(
            TOPIC_TELEMETRY,
            payload=json.dumps(payload),
            hostname=MQTT_BROKER,
            port=MQTT_PORT,
            auth={"username": MQTT_USERNAME, "password": MQTT_PASSWORD},
            tls={} if MQTT_USE_TLS else None,
            qos=1
        )
        logger.debug("Telemetry published for device %s", payload.get("device_id"))
    except Exception:
        logger.exception("Failed to publish telemetry to MQTT")

async def save_location_to_supabase(device_id: str, jamaah_id: str, tenant_id: str, telemetry_data: dict):
    """Save location data to Supabase location_history table"""
    if not supabase_client:
        logger.error("Supabase client not initialized")
        return False
    
    try:
        location = telemetry_data.get("location", {})
        battery = telemetry_data.get("battery", {})
        vitals = telemetry_data.get("vitals", {})
        
        # Validate required fields
        if not location.get("latitude") or not location.get("longitude"):
            logger.warning("Missing latitude or longitude in telemetry data")
            return False
        
        # Insert into location_history
        location_data = {
            "device_id": device_id,
            "jamaah_id": jamaah_id,
            "tenant_id": tenant_id,
            "latitude": location.get("latitude"),
            "longitude": location.get("longitude"),
            "accuracy": location.get("accuracy"),
            "altitude": location.get("altitude"),
            "speed": location.get("speed"),
            "battery_level": battery.get("level"),
            "is_charging": battery.get("is_charging", False),
            "heart_rate": vitals.get("heart_rate") if vitals else None,
            "steps": vitals.get("steps") if vitals else None,
            "recorded_at": telemetry_data.get("timestamp", datetime.utcnow().isoformat())
        }
        
        result = supabase_client.table("location_history").insert(location_data).execute()
        
        if result.data:
            logger.info(f"Location saved to Supabase for jamaah {jamaah_id}")
            
            # Update iot_devices table with latest location and battery.
            # Scope ke jamaah_id milik pemanggil: device_id berasal dari
            # klien, jadi tanpa filter ini jamaah bisa menimpa status/lokasi
            # gelang jamaah lain (spoofing).
            try:
                supabase_client.table("iot_devices").update({
                    "last_lat": location.get("latitude"),
                    "last_lng": location.get("longitude"),
                    "battery_level": battery.get("level"),
                    "last_seen_at": datetime.utcnow().isoformat(),
                    "status": "aktif"
                }).eq("device_mac", device_id).eq("jamaah_id", jamaah_id).execute()
                logger.debug(f"Updated iot_devices table for device {device_id}")
            except Exception as e:
                logger.warning(f"Failed to update iot_devices: {e}")
            
            return True
        else:
            logger.error("Failed to insert location data to Supabase")
            return False
            
    except Exception as e:
        logger.error(f"Error saving location to Supabase: {e}", exc_info=True)
        return False

@router.post("/panic")
@limiter.limit("5/minute")
async def trigger_panic(
    request: Request,
    panic_request: PanicRequest,
    background_tasks: BackgroundTasks,
    current_user: UserSchema = Depends(get_current_user),
):
    """
    SOS Panic Button.

    Durable by design: the incident is persisted to the `incidents` table
    SYNCHRONOUSLY. Only after a successful insert does the API return 200.
    MQTT publish happens afterwards as a best-effort background task —
    Command Center falls back to polling `incidents` when MQTT is down,
    so a failed publish must never lose the SOS.
    """
    if not supabase_client:
        raise HTTPException(status_code=503, detail="Database service unavailable")

    try:
        if not current_user.tenant_id:
            raise HTTPException(status_code=403, detail="User is not assigned to a tenant")

        # ------------------------------------------------------------------
        # 1. Resolve jamaah identity SERVER-SIDE from the authenticated user.
        #    Never trust a client-supplied jamaah_id (spoofing risk).
        # ------------------------------------------------------------------
        jamaah_result = (
            supabase_client.table("jamaah_profiles")
            .select("id")
            .eq("user_id", current_user.id)
            .limit(1)
            .execute()
        )
        if not jamaah_result.data:
            raise HTTPException(status_code=404, detail="Jamaah profile not found for user")
        jamaah_id = jamaah_result.data[0]["id"]

        # ------------------------------------------------------------------
        # 2. Persist the SOS synchronously — this is the source of truth.
        #    `reported_by` links the incident to the reporter's user id.
        # ------------------------------------------------------------------
        incident_payload = {
            "jamaah_id": jamaah_id,
            "tenant_id": current_user.tenant_id,
            "reported_by": current_user.id,
            "jenis": "panic",
            "status": "open",
            # Sumber insiden: 'mobile' (tombol SOS aplikasi) atau 'wearable'
            # (tombol SOS gelang) — keduanya TERPISAH dan tidak boleh saling
            # mempengaruhi state perangkat.
            "source": "mobile",
            "deskripsi": panic_request.deskripsi or "SOS Panic dari aplikasi mobile",
            "lokasi_nama": panic_request.lokasi_nama,
            "lokasi_lat": panic_request.latitude,
            "lokasi_lng": panic_request.longitude,
        }
        incident_result = (
            supabase_client.table("incidents").insert(incident_payload).execute()
        )
        incident = (incident_result.data or [None])[0]

        if not incident:
            # Insert produced no row — do NOT claim success.
            raise HTTPException(
                status_code=503,
                detail="Gagal menyimpan sinyal darurat. Silakan coba lagi atau hubungi petugas.",
            )

        # ------------------------------------------------------------------
        # 3. Best-effort realtime fan-out via MQTT (background).
        #    Failure here no longer loses the SOS.
        # ------------------------------------------------------------------
        mqtt_payload = {
            "event": "panic_alert",
            "incident_id": incident["id"],
            "device_id": panic_request.device_id,
            "jamaah_id": jamaah_id,
            "tenant_id": current_user.tenant_id,
            "source": "mobile",
            # Kosong bila GPS tidak tersedia — konsumen tidak boleh berasumsi
            # koordinat selalu ada.
            "location": (
                {"lat": panic_request.latitude, "lng": panic_request.longitude}
                if panic_request.latitude is not None
                and panic_request.longitude is not None
                else {}
            ),
            "lokasi_nama": panic_request.lokasi_nama,
            "created_at": incident.get("created_at"),
        }
        background_tasks.add_task(publish_panic_mqtt, mqtt_payload)

        logger.info(
            "Panic incident %s persisted for jamaah %s (tenant %s)",
            incident["id"],
            jamaah_id,
            current_user.tenant_id,
        )

        return {
            "success": True,
            "message": "Sinyal darurat berhasil dikirim ke Command Center.",
            "data": {
                "incident_id": incident["id"],
                "status": incident.get("status", "open"),
                "created_at": incident.get("created_at"),
            },
        }
    except HTTPException:
        raise
    except Exception:
        logger.exception("Failed to persist panic incident")
        raise HTTPException(
            status_code=503,
            detail="Gagal menyimpan sinyal darurat. Silakan coba lagi atau hubungi petugas.",
        )


@router.post("/telemetry")
@limiter.limit("120/minute")  # Allow high frequency GPS updates (every 30 seconds)
async def receive_telemetry(
    request: Request, 
    telemetry: TelemetryRequest, 
    background_tasks: BackgroundTasks, 
    current_user: UserSchema = Depends(get_current_user)
):
    """
    Receive GPS telemetry data from mobile app
    Saves location to Supabase and publishes to MQTT broker
    """
    try:
        # Validate user has tenant
        if not current_user.tenant_id:
            raise HTTPException(status_code=403, detail="User is not assigned to a tenant")
        
        # Get jamaah_id from current user
        if not supabase_client:
            raise HTTPException(status_code=503, detail="Database service unavailable")
        
        try:
            # Lookup jamaah profile for current user
            jamaah_result = supabase_client.table("jamaah_profiles")\
                .select("id")\
                .eq("user_id", current_user.id)\
                .limit(1)\
                .execute()
            
            if not jamaah_result.data or len(jamaah_result.data) == 0:
                raise HTTPException(status_code=404, detail="Jamaah profile not found for user")
            
            jamaah_id = jamaah_result.data[0]["id"]
            
        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"Error fetching jamaah profile: {e}")
            raise HTTPException(status_code=500, detail="Failed to fetch jamaah profile")
        
        # Prepare telemetry payload
        telemetry_data = {
            "device_id": telemetry.device_id,
            "timestamp": telemetry.timestamp,
            "location": telemetry.location,
            "battery": telemetry.battery,
            "vitals": telemetry.vitals,
            "device_info": telemetry.device_info
        }
        
        # Save to Supabase (background task for performance)
        background_tasks.add_task(
            save_location_to_supabase, 
            telemetry.device_id, 
            jamaah_id, 
            current_user.tenant_id,
            telemetry_data
        )
        
        # Publish to MQTT broker (optional, background task)
        mqtt_payload = {
            "event": "telemetry_update",
            "device_id": telemetry.device_id,
            "jamaah_id": jamaah_id,
            "tenant_id": current_user.tenant_id,
            "location": telemetry.location,
            "battery": telemetry.battery,
            "timestamp": telemetry.timestamp
        }
        background_tasks.add_task(publish_telemetry_mqtt, mqtt_payload)
        
        logger.info(f"Telemetry received from device {telemetry.device_id} for jamaah {jamaah_id}")
        
        return {
            "success": True,
            "message": "Telemetry data received successfully",
            "data": {
                "device_id": telemetry.device_id,
                "jamaah_id": jamaah_id,
                "recorded_at": telemetry.timestamp
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Failed to process telemetry data")
        raise HTTPException(status_code=500, detail="Failed to process telemetry data")
