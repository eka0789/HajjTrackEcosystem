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
        
        # Ambil role dari user_metadata (default 'jamaah')
        role = user.user_metadata.get("role", "jamaah") if user.user_metadata else "jamaah"
        
        # Fetch tenant_id dari tabel public.users
        user_record = supabase_client.table("users").select("tenant_id").eq("id", user.id).execute()
        tenant_id = user_record.data[0].get("tenant_id") if user_record.data and len(user_record.data) > 0 else None
        
        return UserSchema(
            id=user.id,
            email=user.email or "",
            role=role,
            tenant_id=tenant_id
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail="Authentication failed")

