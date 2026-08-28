from fastapi import APIRouter, HTTPException, Depends, Request
from pydantic import BaseModel, EmailStr
from dependencies.database import supabase_client
from dependencies.ratelimit import limiter

router = APIRouter(
    prefix="/api/v1/auth",
    tags=["Authentication"]
)

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    full_name: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

@router.post("/register")
def register(user: UserRegister):
    if not supabase_client:
        raise HTTPException(status_code=500, detail="Database not configured")
    
    try:
        # Register user with Supabase Auth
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
        
        # Insert into public.users is handled by Supabase Trigger typically, 
        # but here we can explicitly insert if needed, though PRD says users table references auth.users
        # So we'll assume a trigger exists or we insert it manually.
        if res.user:
            # Note: you might need to handle the case if tenant_id is provided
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
@limiter.limit("10/minute")
def login(request: Request, user: UserLogin):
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
