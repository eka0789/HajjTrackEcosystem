from fastapi import FastAPI, BackgroundTasks, HTTPException
from contextlib import asynccontextmanager
from pydantic import BaseModel
import time

# Import MQTT Client
from mqtt_client import start_mqtt, stop_mqtt, publish_message, TOPIC_PANIC, TOPIC_TELEMETRY

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Mulai MQTT Client saat server FastAPI jalan
    start_mqtt()
    yield
    # Shutdown: Matikan MQTT Client
    stop_mqtt()

app = FastAPI(
    title="HajjTrack IoT Bridge API",
    description="Microservice untuk menjembatani perangkat IoT (Gelang) dengan Sistem Inti via MQTT",
    version="1.0.0",
    lifespan=lifespan
)

# Schemas
class PanicAlert(BaseModel):
    device_id: str
    jamaah_id: str
    latitude: float
    longitude: float

class TelemetryData(BaseModel):
    device_id: str
    battery_level: int
    temperature: float
    latitude: float
    longitude: float

@app.get("/")
def read_root():
    return {"message": "HajjTrack IoT Bridge Service is running."}

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "iot-bridge"}

# Endpoint untuk simulasi PUSH Panic Alert dari Mobile App atau Device ke MQTT
@app.post("/api/v1/iot/panic")
def trigger_panic(alert: PanicAlert):
    payload = {
        "event": "panic_button_pressed",
        "device_id": alert.device_id,
        "jamaah_id": alert.jamaah_id,
        "location": {"lat": alert.latitude, "lng": alert.longitude},
        "timestamp": int(time.time())
    }
    
    # Publish ke Mosquitto MQTT agar didengar oleh Web Admin / Pekerja lainnya
    publish_message(TOPIC_PANIC, payload)
    
    return {"status": "success", "message": "Panic alert broadcasted to MQTT broker."}

# Endpoint untuk simulasi Telemetry dari IoT Gateway
@app.post("/api/v1/iot/telemetry")
def send_telemetry(data: TelemetryData):
    payload = {
        "event": "telemetry_update",
        "device_id": data.device_id,
        "battery": data.battery_level,
        "temp": data.temperature,
        "location": {"lat": data.latitude, "lng": data.longitude},
        "timestamp": int(time.time())
    }
    
    publish_message(TOPIC_TELEMETRY, payload)
    
    return {"status": "success", "message": "Telemetry broadcasted to MQTT broker."}
