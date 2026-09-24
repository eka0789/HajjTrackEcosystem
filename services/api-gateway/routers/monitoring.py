"""
Live Pilgrim Monitoring API (spesifikasi §38).

Endpoint snapshot/detail/riwayat/lifecycle SOS/statistik untuk command center.
Realtime per-pilgrim (postgres_changes pada channel /ws/admin/monitoring)
ditangani web-admin via Supabase Realtime — endpoint di sini BUKAN mekanisme
polling utama: dipakai untuk snapshot awal, backfill satu-kali setelah
reconnect, perintah acknowledge/resolve, dan riwayat lokasi.

Pemetaan state machine SOS (vocabulary DB lama dipertahankan agar konsumen
sediaa tidak rusak):
    open        -> ACTIVE
    in_progress -> ACKNOWLEDGED
    resolved    -> RESOLVED

Ketentuan keamanan:
- Akses hanya role kbih_admin / petugas / super_admin dengan tenant valid.
- Semua query di-filter tenant_id (isolation antar KBIH).
- Setiap akses emergency (list SOS, detail SOS) dan aksi acknowledge/resolve
  dicatat ke audit_logs (best-effort — audit gagal tidak membatalkan aksi).
- `iot_devices.is_panic` (state fisik gelang) hanya di-reset untuk insiden
  sumber wearable — aturan yang sama dengan routers.kbih dan web-admin.
"""

import logging
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

from dependencies.auth import get_current_user, UserSchema
from dependencies.database import supabase_client
from routers.kbih import is_wearable_incident

router = APIRouter(
    prefix="/api/v1/admin/monitoring",
    tags=["Live Monitoring"],
)

logger = logging.getLogger("API-Gateway-Monitoring")

# Threshold default — bisa di-override per-request (admin settings).
DEFAULT_STALE_AFTER_SEC = 30
DEFAULT_OFFLINE_AFTER_SEC = 120
LOW_BATTERY = 20  # < 20% dihitung Low Battery pada kartu statistik
LOCATION_SNAPSHOT_LIMIT = 2000
HISTORY_LIMIT = 500
MONITORING_ROLES = ("kbih_admin", "petugas", "super_admin")


# ==============================================================================
# Guards & helpers
# ==============================================================================

def verify_monitoring_operator(user: UserSchema = Depends(get_current_user)) -> UserSchema:
    """Gerbang RBAC: hanya admin/petugas/super_admin dengan tenant."""
    if user.role not in MONITORING_ROLES:
        raise HTTPException(status_code=403, detail="Akses ditolak: Membutuhkan role admin monitoring")
    if not user.tenant_id:
        raise HTTPException(status_code=403, detail="Akses ditolak: Admin tidak terkait dengan KBIH manapun")
    return user


def _require_db():
    if not supabase_client:
        raise HTTPException(status_code=503, detail="Database service unavailable")
    return supabase_client


def _execute(builder, detail: str):
    """
    Jalankan rantai query supabase-py; gagal -> 503.
    AssertionError sengaja diteruskan agar bug pada test double tidak
    tertelan menjadi 503 yang menyesatkan.
    """
    try:
        return builder.execute()
    except AssertionError:
        raise
    except Exception:
        logger.exception(detail)
        raise HTTPException(status_code=503, detail=detail)


def _thresholds(stale_after: int, offline_after: int) -> tuple[int, int]:
    if stale_after >= offline_after:
        raise HTTPException(
            status_code=422,
            detail="stale_after harus lebih kecil dari offline_after",
        )
    return stale_after, offline_after


def _parse_ts(value: Any) -> float | None:
    """ISO timestamp -> epoch detik. Nilai tak terbaca -> None (UNKNOWN)."""
    if not value or not isinstance(value, str):
        return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.timestamp()


def connection_of(last_seen_epoch: float | None, now: float, stale_after: int, offline_after: int) -> str:
    """
    Status koneksi dari umur last_seen (terpisah dari status SOS):
      < stale_after   -> ONLINE
      < offline_after -> STALE
      >= offline_after -> OFFLINE
    """
    if last_seen_epoch is None:
        return "UNKNOWN"
    age = now - last_seen_epoch
    if age < stale_after:
        return "ONLINE"
    if age < offline_after:
        return "STALE"
    return "OFFLINE"


def battery_tier(battery: Any) -> str:
    """GOOD >= 50, LOW 20-49, CRITICAL < 20, UNKNOWN bila tidak valid."""
    if not isinstance(battery, (int, float)) or isinstance(battery, bool):
        return "UNKNOWN"
    if battery < LOW_BATTERY:
        return "CRITICAL"
    if battery < 50:
        return "LOW"
    return "GOOD"


def is_low_battery(battery: Any) -> bool:
    return isinstance(battery, (int, float)) and not isinstance(battery, bool) and battery < LOW_BATTERY


def is_valid_coord(lat: Any, lng: Any) -> bool:
    """Koordinat tidak valid TIDAK boleh dirender sebagai marker (spec §38)."""
    try:
        f_lat, f_lng = float(lat), float(lng)
    except (TypeError, ValueError):
        return False
    return -90 <= f_lat <= 90 and -180 <= f_lng <= 180


def _to_float(value: Any) -> float | None:
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _normalize_users(rel: Any) -> dict | None:
    """Relasi users bisa ter-parse sebagai object (m2o) atau array."""
    if isinstance(rel, list):
        first = rel[0] if rel else None
        return first if isinstance(first, dict) else None
    return rel if isinstance(rel, dict) else None


def _client_meta(request: Request) -> tuple[str | None, str | None]:
    forwarded = request.headers.get("x-forwarded-for", "")
    ip = forwarded.split(",")[0].strip() or (request.client.host if request.client else None)
    return ip or None, request.headers.get("user-agent")


def _insert_audit(
    request: Request,
    admin: UserSchema,
    action: str,
    *,
    entity_id: str | None = None,
    jamaah_id: str | None = None,
    lat: float | None = None,
    lng: float | None = None,
    metadata: dict | None = None,
) -> None:
    """
    Catat aksi/akses emergency ke audit_logs.
    Best-effort: kegagalan audit TIDAK membatalkan aksi emergency
    (hanya dilog) — AssertionError diteruskan agar bug test tetap terlihat.
    """
    if not supabase_client:
        logger.error("[monitoring] audit skipped: db unavailable action=%s", action)
        return
    ip, device = _client_meta(request)
    try:
        supabase_client.table("audit_logs").insert(
            {
                "tenant_id": admin.tenant_id,
                "user_id": admin.id,
                "user_name": admin.email,
                "action": action,
                "entity_type": "incident",
                "entity_id": entity_id,
                "jamaah_id": jamaah_id,
                "location_lat": lat,
                "location_lng": lng,
                "ip_address": ip,
                "device_info": device,
                "metadata": metadata,
            }
        ).execute()
    except AssertionError:
        raise
    except Exception:
        logger.exception("[monitoring] audit insert failed action=%s", action)


def _compute_stats(pilgrims: list[dict]) -> dict:
    online = offline = low_battery = sos_active = 0
    for p in pilgrims:
        if p["connection"] in ("ONLINE", "STALE"):
            online += 1
        else:
            offline += 1
        if is_low_battery(p["battery"]):
            low_battery += 1
        if p["sos"] is not None:
            sos_active += 1
    return {
        "total": len(pilgrims),
        "online": online,
        "offline": offline,
        "low_battery": low_battery,
        "sos_active": sos_active,
    }


def _sos_payload(inc: dict) -> dict | None:
    lat, lng = _to_float(inc.get("lokasi_lat")), _to_float(inc.get("lokasi_lng"))
    return {
        "incident_id": inc.get("id"),
        # open -> ACTIVE, in_progress -> ACKNOWLEDGED (resolved tidak ikut query)
        "status": "ACKNOWLEDGED" if inc.get("status") == "in_progress" else "ACTIVE",
        "triggered_at": inc.get("created_at"),
        "acknowledged_at": inc.get("acknowledged_at"),
        "acknowledged_by": inc.get("acknowledged_by"),
        "lat": lat if lat is not None and is_valid_coord(lat, lng) else None,
        "lng": lng if lat is not None and is_valid_coord(lat, lng) else None,
    }


def _assemble_pilgrim(
    profile: dict,
    device: dict | None,
    loc: dict | None,
    sos: dict | None,
    stale_after: int,
    offline_after: int,
    now: float,
) -> dict:
    users = _normalize_users(profile.get("users"))

    device_seen = _parse_ts(device.get("last_seen_at")) if device else None
    loc_seen = _parse_ts(loc.get("recorded_at")) if loc else None
    candidates = [v for v in (device_seen, loc_seen) if v is not None]
    last_seen = max(candidates) if candidates else None

    lat = lng = None
    if loc and is_valid_coord(loc.get("latitude"), loc.get("longitude")):
        lat, lng = _to_float(loc["latitude"]), _to_float(loc["longitude"])
    elif device and is_valid_coord(device.get("last_lat"), device.get("last_lng")):
        lat, lng = _to_float(device["last_lat"]), _to_float(device["last_lng"])

    sos_info = _sos_payload(sos) if sos else None
    if sos_info and lat is None and sos_info["lat"] is not None:
        # SOS tanpa koordinat perangkat: pakai koordinat insiden bila valid.
        lat, lng = sos_info["lat"], sos_info["lng"]

    # Baterai: pakai pembacaan PALING BARU antara device dan lokasi terakhir
    # (telemetry menulis keduanya; jika update device gagal, lokasi tetap
    # membawa pembacaan terbaru — dan sebaliknya).
    battery = None
    battery_seen = None
    if device and isinstance(device.get("battery_level"), (int, float)):
        battery = device["battery_level"]
        battery_seen = device_seen
    if loc and isinstance(loc.get("battery_level"), (int, float)):
        if battery is None or (
            loc_seen is not None
            and (battery_seen is None or loc_seen > battery_seen)
        ):
            battery = loc["battery_level"]

    device_id = None
    if device and device.get("device_mac"):
        device_id = device["device_mac"]
    elif profile.get("ble_device_id"):
        device_id = profile["ble_device_id"]

    return {
        "id": profile["id"],
        "name": (users or {}).get("full_name") or "Nama tidak tersedia",
        "registration_number": profile.get("nomor_porsi"),
        "phone": (users or {}).get("phone"),
        "device_id": device_id,
        "battery": battery,
        "battery_tier": battery_tier(battery),
        "connection": connection_of(last_seen, now, stale_after, offline_after),
        "last_seen_at": (
            datetime.fromtimestamp(last_seen, tz=timezone.utc).isoformat()
            if last_seen is not None
            else None
        ),
        "lat": lat,
        "lng": lng,
        "location_name": (device or {}).get("last_location_name"),
        "from_phone": bool(loc and str(loc.get("device_id") or "").startswith("PHONE")),
        "sos": sos_info,
    }


def _fetch_live(tenant_id: str, stale_after: int, offline_after: int) -> tuple[list[dict], dict]:
    """Snapshot live satu-tenant: 4 query terarah, koordinat invalid dilewati + dilog."""
    db = _require_db()
    now = datetime.now(timezone.utc).timestamp()

    jamaah_rows = _execute(
        db.table("jamaah_profiles")
        .select("id, nomor_porsi, ble_device_id, users(full_name, phone)")
        .eq("tenant_id", tenant_id),
        "Layanan database tidak tersedia",
    ).data or []
    device_rows = _execute(
        db.table("iot_devices")
        .select(
            "jamaah_id, device_mac, battery_level, last_seen_at, "
            "last_location_name, last_lat, last_lng, is_panic, status"
        )
        .eq("tenant_id", tenant_id),
        "Layanan database tidak tersedia",
    ).data or []
    loc_rows = _execute(
        db.table("location_history")
        .select("jamaah_id, latitude, longitude, battery_level, recorded_at, device_id")
        .eq("tenant_id", tenant_id)
        .order("recorded_at", desc=True)
        .limit(LOCATION_SNAPSHOT_LIMIT),
        "Layanan database tidak tersedia",
    ).data or []
    sos_rows = _execute(
        db.table("incidents")
        .select(
            "id, jamaah_id, status, created_at, lokasi_lat, lokasi_lng, "
            "acknowledged_at, acknowledged_by, resolved_at"
        )
        .eq("tenant_id", tenant_id)
        .eq("jenis", "panic")
        .in_("status", ["open", "in_progress"]),
        "Layanan database tidak tersedia",
    ).data or []

    devices_by_jamaah = {d["jamaah_id"]: d for d in device_rows if d.get("jamaah_id")}

    # Lokasi terbaru per jamaah (query sudah desc -> kemunculan pertama menang).
    latest_loc_by_jamaah: dict[str, dict] = {}
    for row in loc_rows:
        jid = row.get("jamaah_id")
        if not jid:
            continue
        if not is_valid_coord(row.get("latitude"), row.get("longitude")):
            # Data perangkat tidak valid: jangan render sebagai marker, catat error.
            logger.error("[monitoring] invalid location coords skipped: %s", row)
            continue
        if jid not in latest_loc_by_jamaah:
            latest_loc_by_jamaah[jid] = row

    sos_by_jamaah = {s["jamaah_id"]: s for s in sos_rows if s.get("jamaah_id")}

    pilgrims = [
        _assemble_pilgrim(
            profile,
            devices_by_jamaah.get(profile["id"]),
            latest_loc_by_jamaah.get(profile["id"]),
            sos_by_jamaah.get(profile["id"]),
            stale_after,
            offline_after,
            now,
        )
        for profile in jamaah_rows
        if profile.get("id")
    ]
    return pilgrims, _compute_stats(pilgrims)


# ==============================================================================
# Request models
# ==============================================================================

class ResolveSosRequest(BaseModel):
    note: Optional[str] = Field(default=None, max_length=1000, description="Catatan penyelesaian (opsional)")


# ==============================================================================
# Endpoints — deklarasi path statis SEBELUM path param agar tidak tertangkap
# ==============================================================================

@router.get("/pilgrims/live")
def get_live_pilgrims(
    stale_after: int = Query(DEFAULT_STALE_AFTER_SEC, ge=1, le=3600),
    offline_after: int = Query(DEFAULT_OFFLINE_AFTER_SEC, ge=2, le=7200),
    admin: UserSchema = Depends(verify_monitoring_operator),
):
    """Snapshot seluruh jamaah live dalam tenant (initial load / backfill reconnect)."""
    stale_after, offline_after = _thresholds(stale_after, offline_after)
    pilgrims, stats = _fetch_live(admin.tenant_id, stale_after, offline_after)
    return {
        "success": True,
        "data": {
            "pilgrims": pilgrims,
            "stats": stats,
            "fetched_at": datetime.now(timezone.utc).isoformat(),
            "thresholds": {
                "stale_after_sec": stale_after,
                "offline_after_sec": offline_after,
            },
        },
    }


@router.get("/statistics")
def get_statistics(
    stale_after: int = Query(DEFAULT_STALE_AFTER_SEC, ge=1, le=3600),
    offline_after: int = Query(DEFAULT_OFFLINE_AFTER_SEC, ge=2, le=7200),
    admin: UserSchema = Depends(verify_monitoring_operator),
):
    """Statistik kartu dashboard: Total, Online, Offline, Low Battery, SOS Active."""
    stale_after, offline_after = _thresholds(stale_after, offline_after)
    _, stats = _fetch_live(admin.tenant_id, stale_after, offline_after)
    return {
        "success": True,
        "data": {
            "stats": stats,
            "thresholds": {
                "stale_after_sec": stale_after,
                "offline_after_sec": offline_after,
            },
            "fetched_at": datetime.now(timezone.utc).isoformat(),
        },
    }


@router.get("/sos/active")
def get_active_sos(request: Request, admin: UserSchema = Depends(verify_monitoring_operator)):
    """
    Antrian SOS aktif tenant — diurutkan ACTIVE dulu (durasi terpanjang),
    lalu ACKNOWLEDGED. Tiap akses dicatat ke audit_logs (emergency access).
    """
    db = _require_db()
    rows = _execute(
        db.table("incidents")
        .select(
            "id, jamaah_id, status, created_at, acknowledged_at, acknowledged_by, "
            "lokasi_lat, lokasi_lng, lokasi_nama, deskripsi, "
            "jamaah_profiles(users(full_name), nomor_porsi)"
        )
        .eq("tenant_id", admin.tenant_id)
        .eq("jenis", "panic")
        .in_("status", ["open", "in_progress"]),
        "Layanan database tidak tersedia",
    ).data or []

    def sort_key(inc: dict):
        # ACTIVE (open) dulu, lalu ACKNOWLEDGED; dalam kelompok sama,
        # durasi terpanjang (created_at paling awal) di atas.
        rank = 0 if inc.get("status") == "open" else 1
        return (rank, inc.get("created_at") or "")

    rows = sorted(rows, key=sort_key)

    items = []
    for inc in rows:
        rel = inc.get("jamaah_profiles")
        profile = rel[0] if isinstance(rel, list) and rel else (rel if isinstance(rel, dict) else {})
        users = _normalize_users(profile.get("users")) if profile else None
        lat, lng = _to_float(inc.get("lokasi_lat")), _to_float(inc.get("lokasi_lng"))
        valid = is_valid_coord(lat, lng)
        sos = _sos_payload(inc) or {}
        items.append(
            {
                "incident_id": inc.get("id"),
                "jamaah_id": inc.get("jamaah_id"),
                "name": (users or {}).get("full_name") or "Nama tidak tersedia",
                "registration_number": profile.get("nomor_porsi") if profile else None,
                "status": sos.get("status"),
                "triggered_at": inc.get("created_at"),
                "acknowledged_at": inc.get("acknowledged_at"),
                "acknowledged_by": inc.get("acknowledged_by"),
                "lat": lat if valid else None,
                "lng": lng if valid else None,
                "location_name": inc.get("lokasi_nama"),
                "deskripsi": inc.get("deskripsi"),
            }
        )

    _insert_audit(
        request,
        admin,
        "view_sos",
        metadata={"scope": "active_list", "count": len(items)},
    )
    return {"success": True, "data": items}


@router.get("/pilgrims/{jamaah_id}")
def get_pilgrim_detail(
    jamaah_id: str,
    request: Request,
    stale_after: int = Query(DEFAULT_STALE_AFTER_SEC, ge=1, le=3600),
    offline_after: int = Query(DEFAULT_OFFLINE_AFTER_SEC, ge=2, le=7200),
    admin: UserSchema = Depends(verify_monitoring_operator),
):
    """Detail live satu jamaah (ownership dicek via filter tenant)."""
    stale_after, offline_after = _thresholds(stale_after, offline_after)
    db = _require_db()
    now = datetime.now(timezone.utc).timestamp()

    profile_res = _execute(
        db.table("jamaah_profiles")
        .select("id, nomor_porsi, ble_device_id, users(full_name, phone)")
        .eq("id", jamaah_id)
        .eq("tenant_id", admin.tenant_id)
        .limit(1),
        "Layanan database tidak tersedia",
    )
    if not profile_res.data:
        raise HTTPException(status_code=404, detail="Jamaah tidak ditemukan di KBIH ini")
    profile = profile_res.data[0]

    device_res = _execute(
        db.table("iot_devices")
        .select(
            "jamaah_id, device_mac, battery_level, last_seen_at, "
            "last_location_name, last_lat, last_lng, is_panic, status"
        )
        .eq("jamaah_id", jamaah_id)
        .eq("tenant_id", admin.tenant_id)
        .limit(1),
        "Layanan database tidak tersedia",
    )
    device = device_res.data[0] if device_res.data else None

    loc_res = _execute(
        db.table("location_history")
        .select("jamaah_id, latitude, longitude, battery_level, recorded_at, device_id")
        .eq("jamaah_id", jamaah_id)
        .eq("tenant_id", admin.tenant_id)
        .order("recorded_at", desc=True)
        .limit(1),
        "Layanan database tidak tersedia",
    )
    loc = None
    for row in loc_res.data or []:
        if is_valid_coord(row.get("latitude"), row.get("longitude")):
            loc = row
            break
        logger.error("[monitoring] invalid location coords skipped: %s", row)

    sos_res = _execute(
        db.table("incidents")
        .select(
            "id, jamaah_id, status, created_at, lokasi_lat, lokasi_lng, "
            "acknowledged_at, acknowledged_by, resolved_at"
        )
        .eq("jamaah_id", jamaah_id)
        .eq("tenant_id", admin.tenant_id)
        .eq("jenis", "panic")
        .in_("status", ["open", "in_progress"])
        .limit(1),
        "Layanan database tidak tersedia",
    )
    sos = sos_res.data[0] if sos_res.data else None

    pilgrim = _assemble_pilgrim(profile, device, loc, sos, stale_after, offline_after, now)

    if sos:
        # Akses panel emergency wajib diaudit.
        _insert_audit(
            request,
            admin,
            "view_sos",
            entity_id=sos.get("id"),
            jamaah_id=jamaah_id,
            lat=pilgrim.get("lat"),
            lng=pilgrim.get("lng"),
        )

    return {"success": True, "data": pilgrim}


@router.get("/pilgrims/{jamaah_id}/location-history")
def get_location_history(
    jamaah_id: str,
    admin: UserSchema = Depends(verify_monitoring_operator),
):
    """Riwayat lokasi jamaah (urut kronologis, koordinat invalid difilter+dilog)."""
    db = _require_db()

    ownership = _execute(
        db.table("jamaah_profiles")
        .select("id")
        .eq("id", jamaah_id)
        .eq("tenant_id", admin.tenant_id)
        .limit(1),
        "Layanan database tidak tersedia",
    )
    if not ownership.data:
        raise HTTPException(status_code=404, detail="Jamaah tidak ditemukan di KBIH ini")

    rows = _execute(
        db.table("location_history")
        .select("latitude, longitude, recorded_at, battery_level, accuracy, speed")
        .eq("jamaah_id", jamaah_id)
        .eq("tenant_id", admin.tenant_id)
        .order("recorded_at", desc=False)
        .limit(HISTORY_LIMIT),
        "Layanan database tidak tersedia",
    ).data or []

    points = []
    for row in rows:
        if not is_valid_coord(row.get("latitude"), row.get("longitude")):
            logger.error("[monitoring] invalid history coords skipped: %s", row)
            continue
        points.append(
            {
                "latitude": _to_float(row["latitude"]),
                "longitude": _to_float(row["longitude"]),
                "recorded_at": row.get("recorded_at"),
                "battery": row.get("battery_level"),
                "accuracy": _to_float(row.get("accuracy")),
                "speed": _to_float(row.get("speed")),
            }
        )
    return {"success": True, "data": points}


@router.post("/sos/{incident_id}/acknowledge")
def acknowledge_sos(
    incident_id: str,
    request: Request,
    admin: UserSchema = Depends(verify_monitoring_operator),
):
    """
    ACTIVE -> ACKNOWLEDGED. Idempotent: insiden yang sudah in_progress
    tidak di-update ulang dan tidak menghasilkan audit ganda.
    Insiden resolved ditolak (409).
    """
    db = _require_db()
    inc_res = _execute(
        db.table("incidents")
        .select("id, jamaah_id, tenant_id, jenis, status, lokasi_lat, lokasi_lng, created_at")
        .eq("id", incident_id)
        .eq("tenant_id", admin.tenant_id)
        .limit(1),
        "Layanan database tidak tersedia",
    )
    if not inc_res.data or inc_res.data[0].get("jenis") != "panic":
        raise HTTPException(status_code=404, detail="Insiden SOS tidak ditemukan")
    incident = inc_res.data[0]

    if incident.get("status") == "resolved":
        raise HTTPException(status_code=409, detail="SOS sudah diselesaikan dan tidak dapat diakui")

    if incident.get("status") == "in_progress":
        return {
            "success": True,
            "data": {
                "incident_id": incident_id,
                "status": "in_progress",
                "sos_status": "ACKNOWLEDGED",
                "already_acknowledged": True,
                "acknowledged_at": incident.get("acknowledged_at"),
                "acknowledged_by": incident.get("acknowledged_by"),
            },
        }

    now_iso = datetime.now(timezone.utc).isoformat()
    payload = {
        "status": "in_progress",
        "acknowledged_at": now_iso,
        "acknowledged_by": admin.id,
        "updated_at": now_iso,
    }
    try:
        db.table("incidents").update(payload).eq("id", incident_id).execute()
    except AssertionError:
        raise
    except Exception:
        logger.exception("Gagal mengakui SOS %s", incident_id)
        raise HTTPException(status_code=503, detail="Gagal mengakui SOS. Coba lagi.")

    lat, lng = _to_float(incident.get("lokasi_lat")), _to_float(incident.get("lokasi_lng"))
    _insert_audit(
        request,
        admin,
        "acknowledge_sos",
        entity_id=incident_id,
        jamaah_id=incident.get("jamaah_id"),
        lat=lat if lat is not None else None,
        lng=lng if lng is not None else None,
        metadata={"previous_status": incident.get("status")},
    )

    return {
        "success": True,
        "data": {
            "incident_id": incident_id,
            "status": "in_progress",
            "sos_status": "ACKNOWLEDGED",
            "already_acknowledged": False,
            "acknowledged_at": now_iso,
            "acknowledged_by": admin.id,
        },
    }


@router.post("/sos/{incident_id}/resolve")
def resolve_sos(
    incident_id: str,
    data: Optional[ResolveSosRequest] = None,
    request: Request = None,  # type: ignore[assignment]  — diisi FastAPI
    admin: UserSchema = Depends(verify_monitoring_operator),
):
    """
    -> RESOLVED (dengan catatan opsional). Idempotent bila sudah resolved.
    Reset `iot_devices.is_panic` HANYA untuk insiden sumber wearable —
    state fisik gelang tidak boleh disentuh oleh SOS aplikasi mobile.
    """
    db = _require_db()
    inc_res = _execute(
        db.table("incidents")
        .select(
            "id, jamaah_id, tenant_id, jenis, status, source, deskripsi, "
            "lokasi_lat, lokasi_lng, created_at"
        )
        .eq("id", incident_id)
        .eq("tenant_id", admin.tenant_id)
        .limit(1),
        "Layanan database tidak tersedia",
    )
    if not inc_res.data or inc_res.data[0].get("jenis") != "panic":
        raise HTTPException(status_code=404, detail="Insiden SOS tidak ditemukan")
    incident = inc_res.data[0]

    if incident.get("status") == "resolved":
        return {
            "success": True,
            "data": {
                "incident_id": incident_id,
                "status": "resolved",
                "sos_status": "RESOLVED",
                "already_resolved": True,
            },
        }

    note = (data.note.strip() if data and data.note and data.note.strip() else None)
    now_iso = datetime.now(timezone.utc).isoformat()
    payload = {
        "status": "resolved",
        "resolved_at": now_iso,
        "resolved_by": admin.id,
        "resolved_notes": note,
        "updated_at": now_iso,
    }
    try:
        db.table("incidents").update(payload).eq("id", incident_id).execute()
    except AssertionError:
        raise
    except Exception:
        logger.exception("Gagal menyelesaikan SOS %s", incident_id)
        raise HTTPException(status_code=503, detail="Gagal menyelesaikan SOS. Coba lagi.")

    # Reset flag fisik gelang hanya untuk insiden wearable.
    if incident.get("jamaah_id") and is_wearable_incident(incident):
        try:
            db.table("iot_devices").update({"is_panic": False}).eq(
                "jamaah_id", incident["jamaah_id"]
            ).execute()
        except AssertionError:
            raise
        except Exception:
            # Insiden sudah resolved; kegagalan reset flag dicatat, tidak menggagalkan.
            logger.exception("Gagal reset is_panic untuk jamaah %s", incident.get("jamaah_id"))

    lat, lng = _to_float(incident.get("lokasi_lat")), _to_float(incident.get("lokasi_lng"))
    _insert_audit(
        request,
        admin,
        "resolve_sos",
        entity_id=incident_id,
        jamaah_id=incident.get("jamaah_id"),
        lat=lat if lat is not None else None,
        lng=lng if lng is not None else None,
        metadata={"previous_status": incident.get("status"), "note": note},
    )

    return {
        "success": True,
        "data": {
            "incident_id": incident_id,
            "status": "resolved",
            "sos_status": "RESOLVED",
            "already_resolved": False,
            "resolved_at": now_iso,
            "resolved_by": admin.id,
            "note": note,
        },
    }
