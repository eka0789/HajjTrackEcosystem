from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel, EmailStr, Field
from dependencies.database import supabase_client
from dependencies.auth import demo_mode_enabled
from dependencies.ratelimit import limiter
import logging
import uuid

logger = logging.getLogger("API-Gateway-Auth")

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

        # ------------------------------------------------------------------
        # Normalisasi payload user. Aplikasi mobile membaca full_name/role/
        # jamaah_id dari objek user — user Supabase mentah tidak memuatnya,
        # sehingga SOS di sisi mobile gagal. Lengkapi dari tabel users +
        # jamaah_profiles (best-effort: login tetap berhasil meski lookup gagal).
        # ------------------------------------------------------------------
        supa_user = res.user
        metadata = (getattr(supa_user, "user_metadata", None) or {}) if supa_user else {}
        user_payload = {
            "id": supa_user.id if supa_user else None,
            "email": user.email,
            "full_name": metadata.get("full_name") or user.email,
            "role": "jamaah",
            "jamaah_id": None,
        }
        try:
            if supa_user:
                users_res = (
                    supabase_client.table("users")
                    .select("full_name, role")
                    .eq("id", supa_user.id)
                    .limit(1)
                    .execute()
                )
                if users_res.data:
                    user_payload["full_name"] = users_res.data[0].get("full_name") or user_payload["full_name"]
                    user_payload["role"] = users_res.data[0].get("role") or user_payload["role"]
                jamaah_res = (
                    supabase_client.table("jamaah_profiles")
                    .select("id")
                    .eq("user_id", supa_user.id)
                    .limit(1)
                    .execute()
                )
                if jamaah_res.data:
                    user_payload["jamaah_id"] = jamaah_res.data[0]["id"]
        except Exception:
            logger.warning(
                "Gagal melengkapi profil user untuk %s (login tetap berhasil)",
                user.email,
                exc_info=True,
            )

        return {
            "success": True,
            "data": {
                "access_token": res.session.access_token,
                "refresh_token": res.session.refresh_token,
                "user": user_payload
            }
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))


class TokenRefresh(BaseModel):
    refresh_token: str = Field(..., min_length=1, max_length=4096)


@router.post("/refresh")
@limiter.limit("30/minute")
def refresh_access_token(request: Request, body: TokenRefresh):
    """
    Tukar refresh_token lama dengan access_token baru (token rotation).

    Aplikasi mobile memanggil ini SEBELUM mengirim SOS dan saat menerima 401,
    agar sesi lama (JWT kedaluwarsa) tidak menggagalkan tombol darurat.
    """
    token = body.refresh_token.strip()

    # Demo fast path — HANYA saat DEMO MODE aktif. Di production, token dummy
    # jatuh ke verifikasi Supabase di bawah dan ditolak (401).
    if DEMO_MODE_ENABLED:
        for prefix in ("dummy_refresh_", "refresh_"):
            if token.startswith(prefix):
                uid = token[len(prefix):]
                if any(d["id"] == uid for d in DUMMY_USERS.values()):
                    return {
                        "success": True,
                        "data": {
                            "access_token": f"dummy_jwt_token_{uid}",
                            "refresh_token": token,
                        },
                    }

    if not supabase_client:
        raise HTTPException(status_code=503, detail="Database not configured")

    try:
        res = supabase_client.auth.refresh_session(token)
        session = res.session if res else None
        if not session:
            raise HTTPException(status_code=401, detail="Refresh token invalid or expired")
        return {
            "success": True,
            "data": {
                "access_token": session.access_token,
                "refresh_token": session.refresh_token,
            },
        }
    except HTTPException:
        raise
    except Exception:
        logger.warning("Refresh token ditolak oleh Supabase", exc_info=True)
        raise HTTPException(status_code=401, detail="Refresh token invalid or expired")
