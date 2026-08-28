from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from dependencies.ratelimit import limiter
from routers import jamaah, auth, kbih, iot

app = FastAPI(
    title="HajjTrack API Gateway",
    description="Backend API utama untuk melayani aplikasi Mobile Jamaah dan komunikasi internal",
    version="1.0.0"
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

import os

allowed_origins_env = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://localhost:8000")
allowed_origins = [origin.strip() for origin in allowed_origins_env.split(",") if origin.strip()]

# CORS Middleware (Dibatasi untuk domain resmi)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Requested-With"],
)

# Daftarkan Routers
app.include_router(jamaah.router)
app.include_router(auth.router)
app.include_router(kbih.router)
app.include_router(iot.router)

@app.get("/")
def read_root():
    return {"message": "Welcome to HajjTrack API Gateway!"}

@app.get("/health")
def health_check():
    return {"status": "ok", "service": "api-gateway"}
