import json
import logging
import os
import paho.mqtt.publish as publish
from fastapi import APIRouter, HTTPException, BackgroundTasks, Depends, Request
from pydantic import BaseModel, Field
from dependencies.auth import get_current_user, UserSchema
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

class PanicRequest(BaseModel):
    device_id: str
    jamaah_id: str
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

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

@router.post("/panic")
@limiter.limit("5/minute")
async def trigger_panic(request: Request, panic_request: PanicRequest, background_tasks: BackgroundTasks, current_user: UserSchema = Depends(get_current_user)):
    try:
        if not current_user.tenant_id:
            raise HTTPException(status_code=403, detail="User is not assigned to a tenant")
        mqtt_payload = {
            "device_id": request.device_id,
            "jamaah_id": request.jamaah_id,
            "location": {
                "lat": request.latitude,
                "lng": request.longitude
            }
        }
        
        # Kirim publish ke background task agar tidak mem-blokir response ke client
        background_tasks.add_task(publish_panic_mqtt, mqtt_payload)
        
        return {
            "success": True,
            "message": "Sinyal darurat berhasil dikirim ke Command Center.",
            "data": None
        }
    except HTTPException:
        raise
    except Exception:
        logger.exception("Failed to queue panic event")
        raise HTTPException(status_code=500, detail="Failed to process panic event")
