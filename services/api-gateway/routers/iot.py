import json
import paho.mqtt.publish as publish
from fastapi import APIRouter, HTTPException, BackgroundTasks
from pydantic import BaseModel
import logging

router = APIRouter(
    prefix="/api/v1/iot",
    tags=["IoT & Safety"]
)

logger = logging.getLogger("API-Gateway-IoT")

# MQTT Configuration
MQTT_BROKER = "test.mosquitto.org"
MQTT_PORT = 1883
TOPIC_PANIC = "hajjtrack/iot/panic"

class PanicRequest(BaseModel):
    device_id: str
    jamaah_id: str
    latitude: float
    longitude: float

def publish_panic_mqtt(payload: dict):
    try:
        publish.single(
            TOPIC_PANIC,
            payload=json.dumps(payload),
            hostname=MQTT_BROKER,
            port=MQTT_PORT
        )
        logger.info(f"Berhasil mempublish pesan Panic ke MQTT: {payload}")
    except Exception as e:
        logger.error(f"Gagal mempublish ke MQTT: {e}")

@router.post("/panic")
async def trigger_panic(request: PanicRequest, background_tasks: BackgroundTasks):
    try:
        # Konversi payload menjadi format yang dimengerti oleh iot-bridge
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
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Terjadi kesalahan: {str(e)}")
