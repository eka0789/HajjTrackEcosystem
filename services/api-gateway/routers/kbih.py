from fastapi import APIRouter, HTTPException, Depends
from dependencies.database import supabase_client
from dependencies.auth import get_current_user, UserSchema
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter(
    prefix="/api/v1/kbih",
    tags=["KBIH Admin"]
)

class BroadcastMessage(BaseModel):
    judul: str
    pesan: str
    target_group_id: Optional[str] = None # Jika None, berarti ke semua jamaah di tenant

def verify_kbih_admin(user: UserSchema = Depends(get_current_user)):
    if user.role not in ["kbih_admin", "super_admin"]:
        raise HTTPException(status_code=403, detail="Akses ditolak: Membutuhkan role KBIH Admin")
    if not user.tenant_id:
        raise HTTPException(status_code=403, detail="Akses ditolak: Admin tidak terkait dengan KBIH manapun")
    return user

def is_wearable_incident(incident: dict) -> bool:
    """
    True hanya untuk insiden dari tombol SOS gelang (wearable).

    `iot_devices.is_panic` adalah state fisik GELANG, jadi hanya boleh di-reset
    oleh insiden wearable. Insiden SOS aplikasi mobile tidak menyentuhnya —
    tombol SOS aplikasi dan gelang saling terpisah.
    Baris lama (sebelum kolom `source` ada) dikenali dari teks deskripsi.
    """
    source = (incident.get("source") or "").strip().lower()
    if source:
        return source == "wearable"
    return "gelang" in (incident.get("deskripsi") or "").lower()

@router.get("/dashboard")
def kbih_dashboard(admin: UserSchema = Depends(verify_kbih_admin)):
    tenant_id = admin.tenant_id
    
    # Get total jamaah
    jamaah_res = supabase_client.table("jamaah_profiles").select("id", count="exact").eq("tenant_id", tenant_id).execute()
    total_jamaah = jamaah_res.count if jamaah_res.count else 0
    
    # Get active devices
    devices_res = supabase_client.table("iot_devices").select("id", count="exact").eq("tenant_id", tenant_id).eq("status", "aktif").execute()
    active_devices = devices_res.count if devices_res.count else 0
    
    # Get open incidents
    incidents_res = supabase_client.table("incidents").select("id", count="exact").eq("tenant_id", tenant_id).in_("status", ["open", "in_progress"]).execute()
    open_incidents = incidents_res.count if incidents_res.count else 0
    
    return {
        "success": True,
        "data": {
            "total_jamaah": total_jamaah,
            "active_devices": active_devices,
            "open_incidents": open_incidents
        }
    }

@router.get("/jamaah")
def get_jamaah_list(admin: UserSchema = Depends(verify_kbih_admin)):
    tenant_id = admin.tenant_id
    res = supabase_client.table("jamaah_profiles").select("*, users(full_name, email)").eq("tenant_id", tenant_id).execute()
    return {"success": True, "data": res.data}

@router.get("/jamaah/{jamaah_id}")
def get_jamaah_detail(jamaah_id: str, admin: UserSchema = Depends(verify_kbih_admin)):
    tenant_id = admin.tenant_id
    res = supabase_client.table("jamaah_profiles").select("*, users(full_name, email, phone)").eq("id", jamaah_id).eq("tenant_id", tenant_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Jamaah tidak ditemukan di KBIH ini")
        
    return {"success": True, "data": res.data[0]}

class IncidentUpdate(BaseModel):
    status: str = "resolved"
    resolved_notes: Optional[str] = None

@router.get("/incidents")
def get_incidents(admin: UserSchema = Depends(verify_kbih_admin)):
    tenant_id = admin.tenant_id
    res = supabase_client.table("incidents").select("*, jamaah_profiles(users(full_name))").eq("tenant_id", tenant_id).order("created_at", desc=True).execute()
    return {"success": True, "data": res.data}

@router.patch("/incidents/{incident_id}")
def update_incident(incident_id: str, data: IncidentUpdate, admin: UserSchema = Depends(verify_kbih_admin)):
    tenant_id = admin.tenant_id
    inc_res = supabase_client.table("incidents").select("*").eq("id", incident_id).eq("tenant_id", tenant_id).execute()
    if not inc_res.data:
        raise HTTPException(status_code=404, detail="Insiden tidak ditemukan")
    
    incident = inc_res.data[0]
    update_payload = {"status": data.status}
    if data.resolved_notes:
        update_payload["resolved_notes"] = data.resolved_notes
    if data.status in ["resolved", "false_alarm"]:
        from datetime import datetime, timezone
        update_payload["resolved_at"] = datetime.now(timezone.utc).isoformat()
        
    res = supabase_client.table("incidents").update(update_payload).eq("id", incident_id).execute()
    
    if (
        data.status in ["resolved", "false_alarm"]
        and incident.get("jamaah_id")
        and is_wearable_incident(incident)
    ):
        supabase_client.table("iot_devices").update({"is_panic": False}).eq("jamaah_id", incident.get("jamaah_id")).execute()

    return {"success": True, "data": res.data}

@router.post("/broadcast")
def send_broadcast(msg: BroadcastMessage, admin: UserSchema = Depends(verify_kbih_admin)):
    # Simulasikan push notification & simpan log pesan broadcast
    return {
        "success": True,
        "message": "Broadcast terkirim",
        "data": {
            "judul": msg.judul,
            "pesan": msg.pesan,
            "target": "all" if not msg.target_group_id else f"group_{msg.target_group_id}"
        }
    }
