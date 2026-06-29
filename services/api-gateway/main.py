from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routers import jamaah, auth, kbih, iot

app = FastAPI(
    title="HajjTrack API Gateway",
    description="Backend API utama untuk melayani aplikasi Mobile Jamaah dan komunikasi internal",
    version="1.0.0"
)

# CORS Middleware (Untuk mengizinkan request dari web/mobile)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
