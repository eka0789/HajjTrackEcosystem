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
        raise HTTPException(status_code=500, detail="Database not configured")
    
    try:
        # Verifikasi token JWT dengan Supabase (menggunakan getUser)
        res = supabase_client.auth.get_user(token)
        user = res.user
        if not user:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        # Ambil role dan tenant_id dari metadata atau dari tabel public.users
        # Jika menggunakan claims
        role = user.user_metadata.get("role", "jamaah")
        
        # Fetch tambahan tenant_id dari tabel public.users (karena auth.users mungkin tidak punya)
        user_record = supabase_client.table("users").select("tenant_id").eq("id", user.id).single().execute()
        tenant_id = user_record.data.get("tenant_id") if user_record.data else None
        
        return UserSchema(
            id=user.id,
            email=user.email,
            role=role,
            tenant_id=tenant_id
        )
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication error: {str(e)}")
