from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel, EmailStr
from dependencies.database import supabase_client
from dependencies.auth import demo_mode_enabled
from dependencies.ratelimit import limiter
import logging
import uuid

router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"]
)

# -----------------------------------------------------------------------------
# DEMO MODE GATE (single source of truth: dependencies.auth.demo_mode_enabled)
# -----------------------------------------------------------------------------
# Dummy/demo accounts exist ONLY for local development and demos. They are
# hard-disabled when ENVIRONMENT=production (fail-safe: any unparseable or
# missing value counts as production). A startup log line makes the state
# visible to operators.
# -----------------------------------------------------------------------------
DEMO_MODE_ENABLED = demo_mode_enabled()
if DEMO_MODE_ENABLED:
    logger_startup = logging.getLogger("API-Gateway-Auth")
    logger_startup.warning(
        "DEMO MODE ENABLED: dummy accounts and dummy tokens are active. "
        "This MUST NOT be reachable from the public internet."
    )

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

# 2 Akun Dummy Jamaah Resmi & Terintegrasi
DUMMY_USERS = {
    "jamaah1@hajjtrack.com": {
        "password": "Password123!",
        "id": "11111111-aaaa-bbbb-cccc-111111111111",
        "email": "jamaah1@hajjtrack.com",
        "full_name": "H. Ahmad Dahlan",
        "role": "jamaah",
        "jamaah_id": "22222222-2222-2222-2222-222222222221",
        "nomor_porsi": "1300892110",
        "provinsi": "Jawa Tengah",
        "status_perjalanan": "siap_berangkat",
        "kloter": "JTG-14",
        "tahun": 2026,
        "device_mac": "HC-GLG-8821",
        "battery_level": 88
    },
    "jamaah2@hajjtrack.com": {
        "password": "Password123!",
        "id": "22222222-aaaa-bbbb-cccc-222222222222",
        "email": "jamaah2@hajjtrack.com",
        "full_name": "Hj. Siti Fatimah",
        "role": "jamaah",
        "jamaah_id": "22222222-2222-2222-2222-222222222222",
        "nomor_porsi": "1300892111",
        "provinsi": "Jawa Barat",
        "status_perjalanan": "siap_berangkat",
        "kloter": "JKS-08",
        "tahun": 2026,
        "device_mac": "HC-GLG-8822",
        "battery_level": 94
    },
    # Akun Demo Default
    "jamaah@example.com": {
        "password": "password123",
        "id": "33333333-aaaa-bbbb-cccc-333333333333",
        "email": "jamaah@example.com",
        "full_name": "H. Ahmad Fulan",
        "role": "jamaah",
        "jamaah_id": "22222222-2222-2222-2222-222222222221",
        "nomor_porsi": "1300892110",
        "provinsi": "Jawa Tengah",
        "status_perjalanan": "siap_berangkat",
        "kloter": "JTG-14",
        "tahun": 2026,
        "device_mac": "HC-GLG-8821",
        "battery_level": 92
    }
}

@router.post("/register")
def register(user: UserRegister):
    if not supabase_client:
        raise HTTPException(status_code=500, detail="Database not configured")
    
    try:
        res = supabase_client.auth.sign_up({
            "email": user.email,
            "password": user.password,
            "options": {
                "data": {
                    "full_name": user.full_name,
                    "role": "jamaah"
                }
            }
        })
        
        if res.user:
            supabase_client.table("users").upsert({
                "id": res.user.id,
                "email": user.email,
                "full_name": user.full_name,
                "role": "jamaah",
                "tenant_id": None
            }).execute()

        return {"success": True, "data": {"user_id": res.user.id if res.user else None}}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/login")
@limiter.limit("30/minute")
def login(request: Request, user: UserLogin):
    # 1. Cek akun dummy terdaftar (fast path demo; hanya saat DEMO MODE aktif).
    #    Di production jalur ini mati total: dummy email diperlakukan seperti
    #    email biasa dan jatuh ke Supabase Auth di bawah.
    if DEMO_MODE_ENABLED and user.email in DUMMY_USERS:
        dummy = DUMMY_USERS[user.email]
        if user.password == dummy["password"]:
            mock_token = f"dummy_jwt_token_{dummy['id']}"
            return {
                "success": True,
                "data": {
                    "access_token": mock_token,
                    "refresh_token": f"dummy_refresh_{dummy['id']}",
                    "user": {
                        "id": dummy["id"],
                        "email": dummy["email"],
                        "full_name": dummy["full_name"],
                        "role": dummy["role"],
                        "jamaah_id": dummy["jamaah_id"]
                    }
                }
            }
        else:
            raise HTTPException(status_code=401, detail="Kata sandi salah")

    # 2. Login via Supabase Auth jika bukan akun dummy
    if not supabase_client:
        raise HTTPException(status_code=500, detail="Database not configured")
    
    try:
        res = supabase_client.auth.sign_in_with_password({
            "email": user.email,
            "password": user.password
        })
        return {
            "success": True,
            "data": {
                "access_token": res.session.access_token,
                "refresh_token": res.session.refresh_token,
                "user": res.user
            }
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))
