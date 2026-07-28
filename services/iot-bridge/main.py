from fastapi import FastAPI, BackgroundTasks, HTTPException, Header, Depends
from contextlib import asynccontextmanager
from pydantic import BaseModel, Field
import time
import os
from secrets import compare_digest

# Import MQTT Client
from mqtt_client import start_mqtt, stop_mqtt, publish_message, TOPIC_PANIC, TOPIC_TELEMETRY

IOT_API_KEY = os.getenv("IOT_API_KEY", "")

def verify_api_key(x_api_key: str = Header(...)):
    if not IOT_API_KEY:
        raise HTTPException(status_code=503, detail="IoT API is not configured")
    if not compare_digest(x_api_key, IOT_API_KEY):
        raise HTTPException(status_code=401, detail="Invalid API Key credentials")
    return x_api_key

@asynccontextmanager
async def lifespan(app: FastAPI):
    start_mqtt()
    yield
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
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

class TelemetryData(BaseModel):
    device_id: str
    battery_level: int = Field(ge=0, le=100)
    temperature: float = Field(ge=-50, le=100)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)

@app.get("/")
def read_root():
    return {"message": "HajjTrack IoT Bridge Service is running."}

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "iot-bridge"}

# Endpoint untuk simulasi PUSH Panic Alert dari Mobile App atau Device ke MQTT
@app.post("/api/v1/iot/panic", dependencies=[Depends(verify_api_key)])
def trigger_panic(alert: PanicAlert):
    payload = {
        "event": "panic_button_pressed",
        "device_id": alert.device_id,
        "jamaah_id": alert.jamaah_id,
        "location": {"lat": alert.latitude, "lng": alert.longitude},
        "timestamp": int(time.time())
    }
    
    publish_message(TOPIC_PANIC, payload)
    return {"status": "success", "message": "Panic alert broadcasted to MQTT broker."}

# Endpoint untuk simulasi Telemetry dari IoT Gateway
@app.post("/api/v1/iot/telemetry", dependencies=[Depends(verify_api_key)])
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
