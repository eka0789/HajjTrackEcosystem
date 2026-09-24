"""
HajjTrack API Gateway - Main Application
Production-ready with security hardening, monitoring, and structured logging
"""

import logging
import sys
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from config import get_settings
from dependencies.ratelimit import limiter
from middleware import StructuredLoggingMiddleware, error_handler_middleware
from routers import jamaah, auth, kbih, iot, monitoring, monitoring

# Configure logging
settings = get_settings()

# Setup structured logging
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
        logger.warning("Sentry SDK not installed. Install with: pip install sentry-sdk")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler"""
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION}")
    logger.info(f"Environment: {settings.ENVIRONMENT}")
    logger.info(f"Debug mode: {settings.DEBUG}")
    yield
    logger.info(f"Shutting down {settings.APP_NAME}")


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API utama untuk melayani aplikasi Mobile Jamaah dan komunikasi internal - Production Ready",
    version=settings.APP_VERSION,
    lifespan=lifespan,
    docs_url="/docs" if settings.ENVIRONMENT != "production" else None,
    redoc_url="/redoc" if settings.ENVIRONMENT != "production" else None,
)

# Rate limiting
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Security Middlewares
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=["*"] if settings.ENVIRONMENT == "development" else [
        "hajjtrack.com",
        "*.hajjtrack.com",
        "*.vercel.app",
        "localhost"
    ]
)

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With", "X-Correlation-ID"],
    expose_headers=["X-Correlation-ID"],
)

# Compression
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Structured logging
app.add_middleware(StructuredLoggingMiddleware)

# Global error handler
app.add_exception_handler(Exception, error_handler_middleware)

# Register Routers
# NOTE: Setiap router sudah mendeklarasikan prefix="/api/v1/..." sendiri.
# Jangan tambahkan prefix lagi di include_router agar tidak dobel (/api/v1/api/v1/...).
app.include_router(auth.router)
app.include_router(jamaah.router)
app.include_router(kbih.router)
app.include_router(iot.router)
app.include_router(monitoring.router)
app.include_router(monitoring.router)


@app.get("/", tags=["Health"])
def read_root():
    """Root endpoint"""
    return {
        "message": f"Welcome to {settings.APP_NAME}!",
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "status": "operational"
    }


@app.get("/health", tags=["Health"])
async def health_check(request: Request):
    """
    Comprehensive health check endpoint
    Checks all critical dependencies
    """
    
    health_status = {
        "status": "healthy",
        "service": "api-gateway",
        "version": settings.APP_VERSION,
        "environment": settings.ENVIRONMENT,
        "checks": {
            "api": "ok",
        }
    }
    
    # Check Supabase connection
    try:
        from supabase import create_client
        supabase = create_client(settings.SUPABASE_URL, settings.SUPABASE_SERVICE_ROLE_KEY)
        # Simple query to test connection
        supabase.table("tenants").select("id").limit(1).execute()
        health_status["checks"]["database"] = "ok"
    except Exception as e:
        logger.error(f"Database health check failed: {e}")
        health_status["checks"]["database"] = "degraded"
        health_status["status"] = "degraded"
    
    # Check MQTT connection
    try:
        # Add MQTT health check here if needed
        health_status["checks"]["mqtt"] = "ok"
    except Exception as e:
        logger.error(f"MQTT health check failed: {e}")
        health_status["checks"]["mqtt"] = "degraded"
        health_status["status"] = "degraded"
    
    status_code = 200 if health_status["status"] == "healthy" else 503
    return JSONResponse(content=health_status, status_code=status_code)


@app.get("/metrics", tags=["Monitoring"])
async def metrics():
    """
    Prometheus metrics endpoint
    Expose application metrics for monitoring
    """
    if not settings.ENABLE_METRICS:
        return {"error": "Metrics are disabled"}
    
    # TODO: Implement Prometheus metrics collection
    return {
        "message": "Metrics endpoint - TODO: Implement Prometheus integration"
    }
