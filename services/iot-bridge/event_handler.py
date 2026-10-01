"""
HajjTrack IoT Bridge - Event Handler
Konsumen pesan MQTT: menulis ulang event panic/telemetry ke Supabase.

Kontrak payload (satu skema untuk dua produsen):
  - api-gateway   : event "panic_alert" (memuat incident_id — insiden sudah
                    tersimpan sinkron di api-gateway) / "telemetry_update"
                    (battery: dict {level, is_charging}, location: {latitude, ...}).
  - ingest wearable (main.py) : event "panic_button_pressed" (BELUM ada insiden —
                    handler ini yang menyimpan ke tabel incidents) /
                    "telemetry_update" (battery: int, location: {lat, lng}).
"""

import json
import logging
from datetime import datetime, timezone

from database import get_supabase_client
from mqtt_client import TOPIC_PANIC, TOPIC_TELEMETRY

logger = logging.getLogger(__name__)


def _parse_timestamp(raw) -> str:
    """Terima epoch detik (wearable) atau ISO string (api-gateway)."""
    if raw is None:
        return datetime.now(timezone.utc).isoformat()
    if isinstance(raw, (int, float)):
        return datetime.fromtimestamp(raw, tz=timezone.utc).isoformat()
    return str(raw)


def _lookup_device(supabase, device_id: str):
    res = (
        supabase.table("iot_devices")
        .select("id, jamaah_id, tenant_id")
        .eq("device_mac", device_id)
        .limit(1)
        .execute()
    )
    if res.data:
        return res.data[0]
    return None


def handle_telemetry(payload: dict) -> bool:
    """Simpan telemetry ke location_history + perbarui status iot_devices."""
    supabase = get_supabase_client()
    if not supabase:
        logger.error("Supabase client tidak tersedia — telemetry dibuang")
        return False

    device_id = payload.get("device_id")
    if not device_id:
        logger.warning("Telemetry tanpa device_id, dilewati: %s", payload)
        return False

    device = _lookup_device(supabase, device_id)
    if not device:
        logger.warning("Device %s tidak terdaftar di iot_devices — telemetry dilewati", device_id)
        return False

    location = payload.get("location") or {}
    latitude = location.get("latitude", location.get("lat"))
    longitude = location.get("longitude", location.get("lng"))
    if latitude is None or longitude is None:
        logger.warning("Telemetry device %s tanpa koordinat — dilewati", device_id)
        return False

    battery = payload.get("battery")
    if isinstance(battery, dict):
        battery_level = battery.get("level")
        is_charging = bool(battery.get("is_charging", False))
    else:
        # Wearable ingest mengirim baterai sebagai int tunggal
        battery_level = battery
        is_charging = False

    location_row = {
        "device_id": device_id,
        "jamaah_id": device.get("jamaah_id"),
        "tenant_id": device.get("tenant_id"),
        "latitude": latitude,
        "longitude": longitude,
        "accuracy": location.get("accuracy"),
        "speed": location.get("speed"),
        "battery_level": battery_level,
        "is_charging": is_charging,
        "recorded_at": _parse_timestamp(payload.get("timestamp")),
    }
    res = supabase.table("location_history").insert(location_row).execute()
    if not res.data:
        logger.error("Insert location_history gagal untuk device %s", device_id)
        return False

    try:
        supabase.table("iot_devices").update({
            "last_lat": latitude,
            "last_lng": longitude,
            "battery_level": battery_level,
            "last_seen_at": datetime.now(timezone.utc).isoformat(),
            "status": "aktif",
        }).eq("device_mac", device_id).execute()
    except Exception:
        logger.warning("Update iot_devices gagal untuk %s", device_id, exc_info=True)

    logger.info("Telemetry tersimpan untuk device %s", device_id)
    return True


def handle_panic(payload: dict) -> bool:
    """
    Persist SOS dari wearable dan tandai device dalam keadaan panic.

    Sumber insiden dipisah lewat `incidents.source`:
      - "mobile"   → SOS tombol aplikasi (insiden sudah disimpan api-gateway)
      - "wearable" → SOS tombol gelang
    `iot_devices.is_panic` adalah state fisik GELANG, jadi HANYA disentuh
    oleh sumber wearable — SOS aplikasi tidak pernah mengubahnya.
    """
    supabase = get_supabase_client()
    if not supabase:
        logger.error("Supabase client tidak tersedia — panic dibuang")
        return False

    device_id = payload.get("device_id")
    event = payload.get("event", "")
    source = (payload.get("source") or "").strip().lower()
    if source not in ("mobile", "wearable"):
        source = "mobile" if event == "panic_alert" else "wearable"
    location = payload.get("location") or {}
    latitude = location.get("latitude", location.get("lat"))
    longitude = location.get("longitude", location.get("lng"))

    jamaah_id = payload.get("jamaah_id")
    tenant_id = payload.get("tenant_id")

    device = _lookup_device(supabase, device_id) if device_id else None
    if device:
        jamaah_id = jamaah_id or device.get("jamaah_id")
        tenant_id = tenant_id or device.get("tenant_id")

    # 1. Panic dari wearable (ingest HTTP iot-bridge): bila ingest sudah
    #    menyimpannya, payload membawa `incident_id` — jangan di-insert ulang.
    #    Bila tidak (mis. insert di ingest gagal), fallback-nya ada di sini.
    #    Insiden dari aplikasi mobile (event "panic_alert") SELALU sudah
    #    tersimpan sinkron di api-gateway — jangan disentuh.
    if source == "wearable" and not payload.get("incident_id"):
        if not jamaah_id:
            logger.warning("Panic dari device %s tanpa jamaah_id — insiden dilewati", device_id)
        else:
            incident_row = {
                "jamaah_id": jamaah_id,
                "tenant_id": tenant_id,
                "jenis": "panic",
                "status": "open",
                "source": "wearable",
                "deskripsi": "SOS dari gelang HajjCare-Link",
                "lokasi_nama": payload.get("lokasi_nama"),
                "lokasi_lat": latitude,
                "lokasi_lng": longitude,
            }
            res = supabase.table("incidents").insert(incident_row).execute()
            if res.data:
                logger.info("Insiden panic tersimpan untuk jamaah %s", jamaah_id)
            else:
                logger.error("Insert incident gagal untuk device %s", device_id)

    # 2. Tandai GELANG dalam keadaan panic — hanya untuk sumber wearable.
    if device and source == "wearable":
        # Baterai dari adapter cloud (DP battery_percentage), opsional.
        battery = payload.get("battery")
        device_update: dict = {"is_panic": True}
        if isinstance(battery, (int, float)) and 0 <= battery <= 100:
            device_update["battery_level"] = int(battery)
            device_update["last_seen_at"] = datetime.now(timezone.utc).isoformat()
        try:
            supabase.table("iot_devices").update(device_update).eq("device_mac", device_id).execute()
        except Exception:
            logger.warning("Set is_panic gagal untuk %s", device_id, exc_info=True)

    return True


def dispatch_message(topic: str, raw_payload) -> None:
    """Dipanggil dari on_message; tidak pernah melempar exception ke network loop."""
    try:
        if isinstance(raw_payload, (str, bytes, bytearray)):
            payload = json.loads(raw_payload)
        else:
            payload = raw_payload or {}
    except (ValueError, TypeError):
        logger.error("Payload MQTT bukan JSON valid di topik %s", topic)
        return

    try:
        if topic == TOPIC_PANIC:
            handle_panic(payload)
        elif topic == TOPIC_TELEMETRY:
            handle_telemetry(payload)
        else:
            logger.debug("Topik tidak ditangani: %s", topic)
    except Exception:
        logger.exception("Gagal memproses pesan MQTT dari topik %s", topic)
