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
        # MVP/Hackathon bypass for testing mobile app without real auth
        if token == "dummy_token":
            return UserSchema(
                id="22222222-2222-2222-2222-222222222221", # ID of dummy user from seed.sql
                email="dummy@example.com",
                role="jamaah",
                tenant_id="11111111-1111-1111-1111-111111111111"
            )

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
