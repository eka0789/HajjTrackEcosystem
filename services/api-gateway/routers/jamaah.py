from fastapi import APIRouter, HTTPException, Depends
from dependencies.database import supabase_client
from dependencies.auth import get_current_user, UserSchema
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(
    prefix="/api/v1/jamaah",
    tags=["Jamaah"]
)

class ChecklistUpdate(BaseModel):
    status: str
    catatan: Optional[str] = None

class ManasikComplete(BaseModel):
    skor_quiz: Optional[int] = None

class DocumentCreate(BaseModel):
    nama_dokumen: str
    jenis_dokumen: str
    file_url: str
    expiry_date: Optional[str] = None

class UpdateCreate(BaseModel):
    jenis: str = "kabar"
    judul: str
    konten: str
    lokasi_nama: Optional[str] = None
    foto_urls: Optional[List[str]] = None
    is_public: bool = True

def get_jamaah_profile_id(user_id: str) -> str:
    # Helper to get jamaah_profile.id from auth users.id
    if user_id == "22222222-2222-2222-2222-222222222221":
        return user_id # Dummy token bypass

    if not supabase_client:
        raise HTTPException(status_code=500, detail="Database not configured")
    
    res = supabase_client.table("jamaah_profiles").select("id").eq("user_id", user_id).execute()
    if not res.data or len(res.data) == 0:
        raise HTTPException(status_code=404, detail="Jamaah profile not found")
    return res.data[0]["id"]


@router.get("/dashboard")
def get_dashboard(current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    
    # 1. Fetch profil
    response = supabase_client.table("jamaah_profiles").select("*, users(full_name, email)").eq("id", jamaah_id).execute()
    jamaah = response.data[0] if response.data else {}
    
    # 2. Fetch device info
    device_response = supabase_client.table("iot_devices").select("*").eq("jamaah_id", jamaah_id).execute()
    devices = device_response.data
    
    device_info = {"terpasang": False}
    if devices and len(devices) > 0:
        device_info = {
            "terpasang": True,
            "device_id": devices[0].get("device_mac"),
            "baterai": devices[0].get("battery_level"),
            "status": devices[0].get("status"),
            "is_panic": devices[0].get("is_panic")
        }
        
    return {
        "success": True,
        "data": {
            "profil": {
                "id": jamaah.get("id"),
                "nama": (jamaah.get("users") or {}).get("full_name", "Unknown") if isinstance(jamaah.get("users"), dict) else "Unknown",
                "nomor_porsi": jamaah.get("nomor_porsi"),
                "provinsi": jamaah.get("provinsi"),
                "status_perjalanan": jamaah.get("status_perjalanan")
            },
            "estimasi": {
                "hari_lagi": 124, 
                "tahun": jamaah.get("tahun_estimasi"),
                "kloter": "JTG-14"
            },
            "iot": device_info
        }
    }

@router.get("/checklist")
def get_checklist(current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    res = supabase_client.table("jamaah_checklist").select("*, checklist_items(*)").eq("jamaah_id", jamaah_id).execute()
    return {"success": True, "data": res.data}

@router.patch("/checklist/{item_id}")
def update_checklist(item_id: str, data: ChecklistUpdate, current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    res = supabase_client.table("jamaah_checklist").update({
        "status": data.status,
        "catatan": data.catatan
    }).eq("item_id", item_id).eq("jamaah_id", jamaah_id).execute()
    return {"success": True, "data": res.data}

@router.get("/manasik")
def get_manasik(current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    # Get all modules and their progress
    modules_res = supabase_client.table("manasik_modules").select("*").order("urutan").execute()
    progress_res = supabase_client.table("manasik_progress").select("*").eq("jamaah_id", jamaah_id).execute()
    
    progress_map = {p["module_id"]: p for p in progress_res.data}
    
    data = []
    for mod in modules_res.data:
        mod_prog = progress_map.get(mod["id"], {})
        data.append({
            "module": mod,
            "progress": mod_prog
        })
    return {"success": True, "data": data}

@router.post("/manasik/{module_id}/complete")
def complete_manasik(module_id: str, data: ManasikComplete, current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    res = supabase_client.table("manasik_progress").upsert({
        "jamaah_id": jamaah_id,
        "module_id": module_id,
        "is_completed": True,
        "skor_quiz": data.skor_quiz,
        "completed_at": "now()"
    }).execute()
    return {"success": True, "data": res.data}

@router.get("/documents")
def get_documents(current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    res = supabase_client.table("documents").select("*").eq("jamaah_id", jamaah_id).execute()
    return {"success": True, "data": res.data}

@router.post("/documents")
def add_document(data: DocumentCreate, current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    res = supabase_client.table("documents").insert({
        "jamaah_id": jamaah_id,
        "nama_dokumen": data.nama_dokumen,
        "jenis_dokumen": data.jenis_dokumen,
        "file_url": data.file_url,
        "expiry_date": data.expiry_date
    }).execute()
    return {"success": True, "data": res.data}

@router.get("/updates")
def get_updates(current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    res = supabase_client.table("travel_updates").select("*").eq("jamaah_id", jamaah_id).order("created_at", desc=True).execute()
    return {"success": True, "data": res.data}

@router.post("/updates")
def create_update(data: UpdateCreate, current_user: UserSchema = Depends(get_current_user)):
    jamaah_id = get_jamaah_profile_id(current_user.id)
    res = supabase_client.table("travel_updates").insert({
        "jamaah_id": jamaah_id,
        "tenant_id": current_user.tenant_id,
        "posted_by": current_user.id,
        "jenis": data.jenis,
        "judul": data.judul,
        "konten": data.konten,
        "lokasi_nama": data.lokasi_nama,
        "foto_urls": data.foto_urls,
        "is_public": data.is_public
    }).execute()
    return {"success": True, "data": res.data}
