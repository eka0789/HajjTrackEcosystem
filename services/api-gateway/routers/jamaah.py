import logging
from fastapi import APIRouter, HTTPException, Depends
from dependencies.database import supabase_client
from dependencies.auth import get_current_user, UserSchema
from pydantic import BaseModel
from typing import List, Optional

logger = logging.getLogger(__name__)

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

DUMMY_JAMAAH_DATA = {
    "11111111-aaaa-bbbb-cccc-111111111111": {
        "id": "22222222-2222-2222-2222-222222222221",
        "nama": "H. Ahmad Dahlan",
        "nomor_porsi": "1300892110",
        "provinsi": "Jawa Tengah",
        "status_perjalanan": "siap_berangkat",
        "tahun_estimasi": 2026,
        "kloter": "JTG-14",
        "device_id": "HC-GLG-8821",
        "baterai": 88
    },
    "22222222-aaaa-bbbb-cccc-222222222222": {
        "id": "22222222-2222-2222-2222-222222222222",
        "nama": "Hj. Siti Fatimah",
        "nomor_porsi": "1300892111",
        "provinsi": "Jawa Barat",
        "status_perjalanan": "siap_berangkat",
        "tahun_estimasi": 2026,
        "kloter": "JKS-08",
        "device_id": "HC-GLG-8822",
        "baterai": 94
    },
    "33333333-aaaa-bbbb-cccc-333333333333": {
        "id": "22222222-2222-2222-2222-222222222221",
        "nama": "H. Ahmad Fulan",
        "nomor_porsi": "1300892110",
        "provinsi": "Jawa Tengah",
        "status_perjalanan": "siap_berangkat",
        "tahun_estimasi": 2026,
        "kloter": "JTG-14",
        "device_id": "HC-GLG-8821",
        "baterai": 92
    }
}

DEFAULT_CHECKLIST = [
    {"id": "1", "title": "Paspor RI & Visa Haji", "category": "Dokumen & Administrasi", "status": "selesai"},
    {"id": "2", "title": "Pelunasan BIPIH Tahap 2", "category": "Dokumen & Administrasi", "status": "selesai"},
    {"id": "3", "title": "Vaksinasi Meningitis & Polio", "category": "Kesehatan", "status": "selesai"},
    {"id": "4", "title": "Pemeriksaan Kesehatan Istithaah", "category": "Kesehatan", "status": "selesai"},
    {"id": "5", "title": "Kain Ihram (2 Set)", "category": "Perlengkapan", "status": "belum"},
    {"id": "6", "title": "Obat-obatan Pribadi Dokter", "category": "Perlengkapan", "status": "selesai"},
    {"id": "7", "title": "Aktivasi Gelang HajjCare Link", "category": "Perlengkapan", "status": "selesai"}
]

DEFAULT_MANASIK = [
    {
        "module": {
            "id": "mod-1",
            "judul": "Ihram & Niat Haji/Umrah",
            "deskripsi": "Tata cara memakai pakaian ihram, miqat, niat dan larangan ihram.",
            "urutan": 1
        },
        "progress": {"is_completed": True, "skor_quiz": 100}
    },
    {
        "module": {
            "id": "mod-2",
            "judul": "Thawaf di Ka'bah",
            "deskripsi": "Panduan 7 putaran Thawaf di Mataf, doa, dan sunnah di Hijr Ismail.",
            "urutan": 2
        },
        "progress": {"is_completed": True, "skor_quiz": 95}
    },
    {
        "module": {
            "id": "mod-3",
            "judul": "Sa'i Safa & Marwah",
            "deskripsi": "Perjalanan 7 putaran antara bukit Safa dan Marwah.",
            "urutan": 3
        },
        "progress": {"is_completed": False, "skor_quiz": 0}
    },
    {
        "module": {
            "id": "mod-4",
            "judul": "Wukuf di Arafah",
            "deskripsi": "Puncak ibadah haji, adab berdoa di Padang Arafah pada 9 Dzulhijjah.",
            "urutan": 4
        },
        "progress": {"is_completed": False, "skor_quiz": 0}
    }
]

def get_jamaah_profile_id(user_id: str) -> str:
    # 1. Cek User Dummy
    if user_id in DUMMY_JAMAAH_DATA:
        return DUMMY_JAMAAH_DATA[user_id]["id"]

    if not supabase_client:
        return "22222222-2222-2222-2222-222222222221"
    
    try:
        res = supabase_client.table("jamaah_profiles").select("id").eq("user_id", user_id).execute()
        if res.data and len(res.data) > 0:
            return res.data[0]["id"]
    except Exception:
        pass
    return "22222222-2222-2222-2222-222222222221"


@router.get("/dashboard")
def get_dashboard(current_user: UserSchema = Depends(get_current_user)):
    # 1. Jika User Dummy, langsung kembalikan profil terintegrasi
    if current_user.id in DUMMY_JAMAAH_DATA:
        d = DUMMY_JAMAAH_DATA[current_user.id]
        return {
            "success": True,
            "data": {
                "profil": {
                    "id": d["id"],
                    "nama": d["nama"],
                    "nomor_porsi": d["nomor_porsi"],
                    "provinsi": d["provinsi"],
                    "status_perjalanan": d["status_perjalanan"]
                },
                "estimasi": {
                    "hari_lagi": 12,
                    "tahun": d["tahun_estimasi"],
                    "kloter": d["kloter"]
                },
                "iot": {
                    "terpasang": True,
                    "device_id": d["device_id"],
                    "baterai": d["baterai"],
                    "status": "aktif",
                    "is_panic": False
                }
            }
        }

    jamaah_id = get_jamaah_profile_id(current_user.id)
    
    # 2. Fetch dari Supabase
    if supabase_client:
        try:
            response = supabase_client.table("jamaah_profiles").select("*, users(full_name, email)").eq("id", jamaah_id).execute()
            jamaah = response.data[0] if response.data else {}
            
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
                        "nama": (jamaah.get("users") or {}).get("full_name", current_user.email),
                        "nomor_porsi": jamaah.get("nomor_porsi", "1300892110"),
                        "provinsi": jamaah.get("provinsi", "Jawa Tengah"),
                        "status_perjalanan": jamaah.get("status_perjalanan", "siap_berangkat")
                    },
                    "estimasi": {
                        "hari_lagi": 12, 
                        "tahun": jamaah.get("tahun_estimasi", 2026),
                        "kloter": "JTG-14"
                    },
                    "iot": device_info
                }
            }
        except Exception:
            pass

    # Fallback default
    return {
        "success": True,
        "data": {
            "profil": {
                "id": jamaah_id,
                "nama": "Jamaah HajjTrack",
                "nomor_porsi": "1300892110",
                "provinsi": "Jawa Tengah",
                "status_perjalanan": "siap_berangkat"
            },
            "estimasi": {
                "hari_lagi": 12,
                "tahun": 2026,
                "kloter": "JTG-14"
            },
            "iot": {
                "terpasang": True,
                "device_id": "HC-GLG-8821",
                "baterai": 90,
                "status": "aktif",
                "is_panic": False
            }
        }
    }

@router.get("/checklist")
def get_checklist(current_user: UserSchema = Depends(get_current_user)):
    if current_user.id in DUMMY_JAMAAH_DATA or not supabase_client:
        return {"success": True, "data": DEFAULT_CHECKLIST}

    jamaah_id = get_jamaah_profile_id(current_user.id)
    try:
        res = supabase_client.table("jamaah_checklist").select("*, checklist_items(*)").eq("jamaah_id", jamaah_id).execute()
        return {"success": True, "data": res.data or DEFAULT_CHECKLIST}
    except Exception:
        return {"success": True, "data": DEFAULT_CHECKLIST}

@router.patch("/checklist/{item_id}")
def update_checklist(item_id: str, data: ChecklistUpdate, current_user: UserSchema = Depends(get_current_user)):
    if current_user.id in DUMMY_JAMAAH_DATA or not supabase_client:
        return {"success": True, "data": {"item_id": item_id, "status": data.status}}

    jamaah_id = get_jamaah_profile_id(current_user.id)
    try:
        res = supabase_client.table("jamaah_checklist").update({
            "status": data.status,
            "catatan": data.catatan
        }).eq("item_id", item_id).eq("jamaah_id", jamaah_id).execute()
        return {"success": True, "data": res.data}
    except Exception:
        return {"success": True, "data": {"item_id": item_id, "status": data.status}}

@router.get("/manasik")
def get_manasik(current_user: UserSchema = Depends(get_current_user)):
    if current_user.id in DUMMY_JAMAAH_DATA or not supabase_client:
        return {"success": True, "data": DEFAULT_MANASIK}

    jamaah_id = get_jamaah_profile_id(current_user.id)
    try:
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
        return {"success": True, "data": data or DEFAULT_MANASIK}
    except Exception:
        return {"success": True, "data": DEFAULT_MANASIK}

@router.post("/manasik/{module_id}/complete")
def complete_manasik(module_id: str, data: ManasikComplete, current_user: UserSchema = Depends(get_current_user)):
    return {"success": True, "data": {"module_id": module_id, "is_completed": True, "skor_quiz": data.skor_quiz}}

@router.get("/documents")
def get_documents(current_user: UserSchema = Depends(get_current_user)):
    return {
        "success": True,
        "data": [
            {
                "nama_dokumen": "Paspor RI",
                "jenis_dokumen": "Identitas Utama",
                "file_url": "https://example.com/paspor.pdf",
                "expiry_date": "2029-08-15"
            },
            {
                "nama_dokumen": "Visa Haji 1447H / 2026M",
                "jenis_dokumen": "Dokumen Perjalanan",
                "file_url": "https://example.com/visa.pdf",
                "expiry_date": "2026-07-30"
            },
            {
                "nama_dokumen": "Sertifikat Vaksin Meningitis",
                "jenis_dokumen": "Kesehatan",
                "file_url": "https://example.com/vaksin.pdf",
                "expiry_date": "2027-05-10"
            }
        ]
    }

@router.get("/updates")
def get_updates(current_user: UserSchema = Depends(get_current_user)):
    if not supabase_client:
        raise HTTPException(status_code=503, detail="Database service unavailable")

    if current_user.id in DUMMY_JAMAAH_DATA:
        return {"success": True, "data": []}
    if not current_user.tenant_id:
        return {"success": True, "data": []}

    try:
        profile_result = (
            supabase_client.table("jamaah_profiles")
            .select("id")
            .eq("user_id", current_user.id)
            .eq("tenant_id", current_user.tenant_id)
            .limit(1)
            .execute()
        )
        if not profile_result.data:
            return {"success": True, "data": []}
        jamaah_id = profile_result.data[0]["id"]

        updates_result = (
            supabase_client.table("travel_updates")
            .select("id, jenis, judul, konten, lokasi_nama, foto_urls, is_public, created_at")
            .eq("tenant_id", current_user.tenant_id)
            .or_(f"jamaah_id.eq.{jamaah_id},and(jamaah_id.is.null,is_public.eq.true)")
            .order("created_at", desc=True)
            .limit(100)
            .execute()
        )
        return {"success": True, "data": updates_result.data or []}
    except Exception:
        logger.exception("Failed to load travel updates for user %s", current_user.id)
        raise HTTPException(status_code=503, detail="Kabar jamaah sementara tidak tersedia")
