from fastapi import Depends, HTTPException, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dependencies.database import supabase_client
from pydantic import BaseModel

try:
    from config import get_settings
except ImportError:  # pragma: no cover - config-less environments
    get_settings = None

security = HTTPBearer()


def demo_mode_enabled() -> bool:
    """
    Single source of truth for whether dummy tokens/accounts are acceptable.
    Fail-safe: any missing/unparseable config counts as production (disabled).
    """
    if get_settings is None:
        return False
    try:
        env = str(get_settings().ENVIRONMENT or "production").strip().lower()
    except Exception:
        return False
    return env not in ("production", "prod", "1", "true", "yes", "on")

class UserSchema(BaseModel):
    id: str
    email: str
    role: str
    tenant_id: str | None = None

DUMMY_USERS_BY_ID = {
    "11111111-aaaa-bbbb-cccc-111111111111": {
        "email": "jamaah1@hajjtrack.com",
        "role": "jamaah",
        "tenant_id": "11111111-1111-1111-1111-111111111111"
    },
    "22222222-aaaa-bbbb-cccc-222222222222": {
        "email": "jamaah2@hajjtrack.com",
        "role": "jamaah",
        "tenant_id": "11111111-1111-1111-1111-111111111111"
    },
    "33333333-aaaa-bbbb-cccc-333333333333": {
        "email": "jamaah@example.com",
        "role": "jamaah",
        "tenant_id": "11111111-1111-1111-1111-111111111111"
    }
}

def get_current_user(credentials: HTTPAuthorizationCredentials = Security(security)) -> UserSchema:
    token = credentials.credentials

    # Demo fast path — ONLY when demo mode is explicitly enabled for a
    # non-production environment. In production these tokens are treated as
    # garbage and fall through to real Supabase verification (-> 401).
    if demo_mode_enabled():
        if token.startswith("dummy_jwt_token_"):
            uid = token.replace("dummy_jwt_token_", "")
            if uid in DUMMY_USERS_BY_ID:
                user_info = DUMMY_USERS_BY_ID[uid]
                return UserSchema(
                    id=uid,
                    email=user_info["email"],
                    role=user_info["role"],
                    tenant_id=user_info["tenant_id"]
                )
        elif token == "demo_token":
            return UserSchema(
                id="11111111-aaaa-bbbb-cccc-111111111111",
                email="jamaah1@hajjtrack.com",
                role="jamaah",
                tenant_id="11111111-1111-1111-1111-111111111111"
            )
    
    if not supabase_client:
        raise HTTPException(status_code=500, detail="Database connection error")
    
    try:
        # Verifikasi token JWT dengan Supabase (menggunakan getUser)
        res = supabase_client.auth.get_user(token)
        user = res.user
        if not user:
            raise HTTPException(status_code=401, detail="Invalid or expired token")
        
        user_record = supabase_client.table("users").select("role, tenant_id, is_active").eq("id", user.id).limit(1).execute()
        if not user_record.data or not user_record.data[0].get("is_active", False):
            raise HTTPException(status_code=403, detail="User is inactive or not provisioned")

        record = user_record.data[0]
        return UserSchema(
            id=user.id,
            email=user.email or "",
            role=record["role"],
            tenant_id=record.get("tenant_id")
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail="Authentication failed")
