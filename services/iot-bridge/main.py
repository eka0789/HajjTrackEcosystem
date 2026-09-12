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


@app.post("/api/v1/iot/panic", dependencies=[Depends(verify_api_key)], tags=["IoT"])
def trigger_panic(alert: PanicAlert):
    """
    Trigger panic alert from IoT device
    Publishes panic event to MQTT broker
    """
    try:
        payload = {
            "event": "panic_button_pressed",
            "device_id": alert.device_id,
            "jamaah_id": alert.jamaah_id,
            "location": {"lat": alert.latitude, "lng": alert.longitude},
            "timestamp": int(time.time())
        }
        
        success = publish_message(TOPIC_PANIC, payload, qos=2)  # QoS 2 for critical alerts
        
        if success:
            logger.info(f"Panic alert published for device {alert.device_id}")
            return {
                "status": "success",
                "message": "Panic alert broadcasted to MQTT broker",
                "device_id": alert.device_id
            }
        else:
            raise HTTPException(status_code=503, detail="Failed to publish panic alert to MQTT broker")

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
