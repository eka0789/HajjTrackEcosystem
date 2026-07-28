from fastapi import Depends, HTTPException, Security
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dependencies.database import supabase_client
from pydantic import BaseModel

security = HTTPBearer()

class UserSchema(BaseModel):
    id: str
    email: str
    role: str
    tenant_id: str | None = None

def get_current_user(credentials: HTTPAuthorizationCredentials = Security(security)) -> UserSchema:
    token = credentials.credentials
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

