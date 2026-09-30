"""
HajjTrack Tuya Bridge — adapter cloud Tuya -> iot-bridge.

Gelang + gateway Anda berbasis Tuya (OUI bc:35:1e & d8:fc:92 = Tuya Smart Inc):
SOS yang ditekan di gelang naik ke CLOUD TUYA lewat gateway, bukan ke broker
MQTT HajjTrack. Script ini menjembatani:

    Cloud Tuya (polling DP status) -> POST http://iot-bridge:8001/api/v1/iot/panic
                                   -> Supabase incidents -> dashboard

Konfigurasi via environment (.env, lihat .env.example):
    TUYA_ACCESS_ID / TUYA_ACCESS_SECRET   -> iot.tuya.com -> Cloud -> project
    TUYA_REGION                           -> cn|us|eu|in|sg  (Data Center project)
    TUYA_DEVICE_MAP                       -> JSON:
        {"<tuya_device_id>": {"mac": "d8:fc:92:96:24:8f",
                              "dp": "emergency_event",
                              "jamaah_id": "<uuid-opsional>",
                              "lat": 21.422487, "lng": 39.826206}}
    IOT_BRIDGE_URL / IOT_API_KEY          -> iot-bridge HajjTrack
    TUYA_POLL_SECONDS (default 2), SOS_DEDUP_SECONDS (default 15)

TUYA_DEVICE_ID diambil dari console -> Devices; DP SOS dilihat dari device
detail (DP code) — ditekan tombolnya saat halaman terbuka, DP yang berubah nilainya
adalah DP SOS. `dp` boleh beberapa nilai dipisah koma.

`jamaah_id` opsional: bila device_mac dikenali iot-bridge (migration
20260930000001 sudah jalan), identitas dari DB yang dipakai. Nilai di sini
hanya placeholder agar lolos validasi schema endpoint.
"""

import hashlib
import hmac
import json
import logging
import os
import time
from pathlib import Path

import requests
from dotenv import load_dotenv

# Muat .env dari folder script (bukan cwd) agar `python tuya_bridge.py`
# foreground memakai nilai yang sama dengan systemd EnvironmentFile.
load_dotenv(Path(__file__).with_name(".env"))

logging.basicConfig(
    level=os.getenv("LOG_LEVEL", "INFO"),
    format="%(asctime)s [%(levelname)s] %(message)s",
)
log = logging.getLogger("tuya-bridge")

CID = os.environ.get("TUYA_ACCESS_ID", "")
CSEC = os.environ.get("TUYA_ACCESS_SECRET", "")
REGION = os.getenv("TUYA_REGION", "sg").lower()
BASE = {
    "cn": "https://openapi.tuyacn.com",
    "us": "https://openapi.tuyaus.com",
    "eu": "https://openapi.tuyaeu.com",
    "in": "https://openapi.tuyain.com",
    "sg": "https://openapi.tuyaglobal.com",
}.get(REGION, os.getenv("TUYA_API_BASE", ""))
DEVICES = json.loads(os.getenv("TUYA_DEVICE_MAP", "{}"))
BRIDGE = os.getenv("IOT_BRIDGE_URL", "http://localhost:8001").rstrip("/")
BRIDGE_KEY = os.getenv("IOT_API_KEY", "")
POLL_SEC = float(os.getenv("TUYA_POLL_SECONDS", "2"))
DEDUP_SEC = float(os.getenv("SOS_DEDUP_SECONDS", "15"))
# Gaya signature Tuya: sebagian dokumentasi menandatangani path lengkap
# ("/v1.0/..."), SDK terbaru memakai tanpa prefiks versi. Bila API membalas
# error 1106/1100/1101 "Invalid signature/param", ubah ke "no-version".
SIGN_STYLE = os.getenv("TUYA_SIGN_STYLE", "full").lower()

_token = {"value": "", "exp": 0.0}


def _signed_uri(uri: str) -> str:
    if SIGN_STYLE == "no-version":
        return uri.replace("/v1.0/", "", 1) if uri.startswith("/v1.0/") else uri.lstrip("/")
    return uri


def _headers(method: str, uri: str, body: str = "", with_token: bool = True) -> dict:
    t = str(int(time.time() * 1000))
    tok = _token["value"] if with_token else ""
    plain = CID + tok + t + method + _signed_uri(uri)
    sign = hmac.new(CSEC.encode(), plain.encode(), hashlib.sha256).hexdigest()
    h = {
        "SignatureMethod": "HMAC-SHA256",
        "t": t,
        "sign": sign,
        "client_id": CID,
        "Content-Type": "application/json;chartset=utf-8",
        "Referer": "hajjtrack.id",
    }
    if with_token:
        h["access_token"] = tok
    return h


def _get_token() -> None:
    uri = "/v1.0/token?grant_type=1"
    r = requests.get(BASE + uri, headers=_headers("GET", uri, with_token=False), timeout=15)
    d = r.json()
    if not d.get("success"):
        raise RuntimeError(f"Tuya token gagal: {d}")
    _token["value"] = d["result"]["access_token"]
    _token["exp"] = time.time() + int(d["result"].get("expire_time", 7200)) - 60
    log.info("Tuya access token OK (exp %ss)", d["result"].get("expire_time"))


def _get(path: str) -> dict:
    if time.time() >= _token["exp"]:
        _get_token()
    for attempt in (1, 2):
        r = requests.get(BASE + path, headers=_headers("GET", path), timeout=15)
        d = r.json()
        # token kedaluwarsa -> refresh sekali lalu ulangi
        if not d.get("success") and d.get("code") in (1010, 1011) and attempt == 1:
            _token["exp"] = 0
            _get_token()
            continue
        return d
    return d


def _truthy(v) -> bool:
    return v is True or (isinstance(v, str) and v.lower() in ("true", "1")) or (
        isinstance(v, (int, float)) and v > 0
    )


def _send_panic(cfg: dict) -> None:
    body = {
        "device_id": cfg["mac"],                      # WAJIB == iot_devices.device_mac (lowercase)
        "jamaah_id": cfg.get("jamaah_id") or "tuya-bridge",  # diganti identitas DB oleh bridge
        "latitude": float(cfg.get("lat", 0)),
        "longitude": float(cfg.get("lng", 0)),
    }
    r = requests.post(
        BRIDGE + "/api/v1/iot/panic",
        headers={"X-API-Key": BRIDGE_KEY, "Content-Type": "application/json"},
        json=body,
        timeout=15,
    )
    log.info("SOS %s -> bridge %s: %s", cfg["mac"], r.status_code, r.text[:300])


def main() -> None:
    missing = [k for k, v in {
        "TUYA_ACCESS_ID": CID,
        "TUYA_ACCESS_SECRET": CSEC,
        "TUYA_REGION (known: cn|us|eu|in|sg, else set TUYA_API_BASE)": BASE,
        "TUYA_DEVICE_MAP (JSON object)": DEVICES,
        "IOT_API_KEY": BRIDGE_KEY,
    }.items() if not v]
    if missing:
        raise SystemExit(
            "Variabel kosong/tidak kebaca di .env: "
            + "; ".join(missing)
            + "  (file yang dibaca: " + str(Path(__file__).with_name(".env")) + ")"
        )
    _get_token()
    last_fire = {}
    log.info("Mulai polling %d device tiap %.1fs", len(DEVICES), POLL_SEC)
    while True:
        now = time.time()
        for dev_id, cfg in DEVICES.items():
            dps = [d.strip() for d in str(cfg.get("dp", "emergency_event")).split(",") if d.strip()]
            try:
                res = _get(f"/v1.0/devices/{dev_id}/status")
            except Exception:
                log.exception("poll %s gagal", dev_id)
                continue
            result = res.get("result") or []
            status = {item.get("code"): item.get("value") for item in result}
            hit = any(dp in status and _truthy(status[dp]) for dp in dps)
            if hit and now - last_fire.get(dev_id, 0) > DEDUP_SEC:
                last_fire[dev_id] = now
                _send_panic(cfg)
        time.sleep(POLL_SEC)


if __name__ == "__main__":
    main()
