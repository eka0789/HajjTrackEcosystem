"""
HajjTrack Tuya Bridge — adapter cloud Tuya -> iot-bridge.

Gelang + gateway Anda berbasis Tuya (OUI bc:35:1e & d8:fc:92 = Tuya Smart Inc):
SOS yang ditekan di gelang naik ke CLOUD TUYA lewat gateway, bukan ke broker
MQTT HajjTrack. Script ini menjembatani:

    Cloud Tuya (polling DP status) -> POST http://iot-bridge:8001/api/v1/iot/panic
                                   -> Supabase incidents -> dashboard

Signature mengikuti algoritma resmi tuya-iot-py-sdk (str-to-sign dengan newline
+ SHA256(body), HMAC hex UPPERCASE). Kredensial & region via .env
(lihat .env.example; region bisa dicari otomatis: python tuya_bridge.py --probe).
"""

import hashlib
import hmac
import json
import logging
import os
import sys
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
REGION = os.getenv("TUYA_REGION", "").strip().lower()
# Data center resmi Tuya Cloud OpenAPI (per SDK tuya-iot-py-sdk; domain
# "sg"/"tuyaglobal" TIDAK ADA — connect timeout selamanya). Project di console
# memakai salah satu dari ini; tidak yakin? jalankan: python tuya_bridge.py --probe
API_ENDPOINTS = {
    "cn": "https://openapi.tuyacn.com",
    "us": "https://openapi.tuyaus.com",
    "eu": "https://openapi.tuyaeu.com",
    "in": "https://openapi.tuyain.com",
}
BASE = API_ENDPOINTS.get(REGION) or os.getenv("TUYA_API_BASE", "").rstrip("/")
try:
    DEVICES = json.loads(os.getenv("TUYA_DEVICE_MAP", "{}"))
    if not isinstance(DEVICES, dict):
        DEVICES = {}
except ValueError:
    DEVICES = {}
BRIDGE = os.getenv("IOT_BRIDGE_URL", "http://localhost:8001").rstrip("/")
BRIDGE_KEY = os.getenv("IOT_API_KEY", "")
POLL_SEC = float(os.getenv("TUYA_POLL_SECONDS", "2"))
DEDUP_SEC = float(os.getenv("SOS_DEDUP_SECONDS", "15"))
API_TIMEOUT = float(os.getenv("TUYA_HTTP_TIMEOUT", "10"))

_token = {"value": "", "exp": 0.0}


def _string_to_sign(method: str, uri_with_qs: str, body) -> str:
    content = json.dumps(body) if body else ""
    content_hash = hashlib.sha256(content.encode("utf8")).hexdigest().lower()
    return f"{method}\n{content_hash}\n\n{uri_with_qs}"


def _signed_headers(method: str, path: str, params: dict | None = None,
                    body=None, with_token: bool = True) -> tuple[dict, str]:
    uri = path
    if params:
        qs = "&".join(f"{k}={params[k]}" for k in sorted(params))
        uri = f"{path}?{qs}"
    t = str(int(time.time() * 1000))
    tok = _token["value"] if with_token else ""
    msg = CID + tok + t + _string_to_sign(method, uri, body)
    sign = hmac.new(CSEC.encode("utf8"), msg.encode("utf8"), hashlib.sha256).hexdigest().upper()
    headers = {
        "client_id": CID,
        "sign": sign,
        "sign_method": "HMAC-SHA256",
        "t": t,
        "access_token": tok,
        "Content-Type": "application/json;chartset=utf-8",
    }
    return headers, uri


def _get_token() -> None:
    headers, uri = _signed_headers("GET", "/v1.0/token", params={"grant_type": "1"},
                                   with_token=False)
    try:
        r = requests.get(BASE + uri, headers=headers, timeout=API_TIMEOUT)
    except requests.exceptions.RequestException as e:
        raise SystemExit(
            f"TIDAK BISA menghubungkan {BASE} ({type(e).__name__}).\n"
            "  Kemungkinan TUYA_REGION salah — endpoint resmi: "
            + ", ".join(f"{k}={v}" for k, v in API_ENDPOINTS.items())
            + " (cek Data Center project di console, atau `python tuya_bridge.py --probe`).\n"
            "  Bila SEMUA region tak terjangkau: cek akses internet keluar VPS "
            "(tes: curl -I https://openapi.tuyacn.com)."
        ) from e
    try:
        d = r.json()
    except ValueError:
        raise RuntimeError(f"Tuya token: response bukan JSON (HTTP {r.status_code}): {r.text[:200]}")
    if not d.get("success"):
        raise RuntimeError(
            f"Tuya token gagal via {BASE}: {d}\n  "
            "2009 'clientId is invalid' = AccessId salah ATAU project tidak berada di "
            "data center ini — jalankan `--probe` utk menemukan region yang benar.\n  "
            "1004/invalid sign = AccessSecret salah."
        )
    _token["value"] = d["result"]["access_token"]
    _token["exp"] = time.time() + int(d["result"].get("expire_time", 7200)) - 60
    log.info("Tuya access token OK via %s (exp %ss)", BASE, d["result"].get("expire_time"))


def _get(path: str) -> dict:
    if time.time() >= _token["exp"]:
        _get_token()
    d = {}
    for attempt in (1, 2):
        headers, uri = _signed_headers("GET", path)
        r = requests.get(BASE + uri, headers=headers, timeout=API_TIMEOUT)
        d = r.json()
        # token kedaluwarsa -> refresh sekali lalu ulangi
        if not d.get("success") and d.get("code") in (1010, 1011) and attempt == 1:
            _token["exp"] = 0
            _get_token()
            continue
        return d
    return d


def probe() -> None:
    """Coba token ke SEMUA endpoint resmi; sebut mana yang mengenal project."""
    print("Probe AccessId ke 4 data center resmi Tuya:")
    any_ok = False
    for reg, base in API_ENDPOINTS.items():
        headers, uri = _signed_headers("GET", "/v1.0/token", params={"grant_type": "1"},
                                      with_token=False)
        try:
            r = requests.get(base + uri, headers=headers, timeout=API_TIMEOUT)
            d = r.json()
            if d.get("success"):
                any_ok = True
                msg = "TOKEN OK  <-- pakai TUYA_REGION=" + reg
            else:
                msg = f"ditolak (code {d.get('code')}: {d.get('msg')})"
        except Exception as e:
            msg = f"tidak terjangkau ({type(e).__name__})"
        print(f"  {reg:3s} {base:34s} {msg}")
    if not any_ok:
        print("\nTidak ada DC resmi yang mengenali project ini. Buka console iot.tuya.com ->")
        print("Cloud -> Development -> project kamu -> **API Explorer**: lihat tulisan")
        print("'Server URL' yang tampil untuk project tsb, lalu isi di .env:")
        print("  TUYA_API_BASE=https://<server-url-dari-console>")


def _truthy(v) -> bool:
    return v is True or (isinstance(v, str) and v.lower() in ("true", "1")) or (
        isinstance(v, (int, float)) and v > 0
    )


def _send_panic(cfg: dict) -> None:
    body = {
        "device_id": cfg["mac"],                      # WAJIB == iot_devices.device_mac (lowercase)
        "jamaah_id": cfg.get("jamaah_id") or "tuya-bridge",  # identitas DB dipakai bridge
        "latitude": float(cfg.get("lat", 0)),
        "longitude": float(cfg.get("lng", 0)),
    }
    try:
        r = requests.post(BRIDGE + "/api/v1/iot/panic",
                          headers={"X-API-Key": BRIDGE_KEY, "Content-Type": "application/json"},
                          json=body, timeout=15)
        log.info("SOS %s -> bridge HTTP %s: %s", cfg["mac"], r.status_code, r.text[:300])
    except requests.exceptions.RequestException as e:
        log.error("SOS %s GAGAL dikirim ke bridge: %s", cfg["mac"], e)


def main() -> None:
    problems = []
    if not CID: problems.append("TUYA_ACCESS_ID kosong")
    if not CSEC: problems.append("TUYA_ACCESS_SECRET kosong")
    if not BASE:
        problems.append(
            f"TUYA_REGION='{REGION or '(kosong)'}' tidak dikenal — endpoint resmi: "
            + ", ".join(f"{k}={v}" for k, v in API_ENDPOINTS.items())
            + " (cek Data Center project, atau `python tuya_bridge.py --probe`)"
        )
    if not DEVICES: problems.append("TUYA_DEVICE_MAP kosong / bukan JSON object valid")
    if not BRIDGE_KEY: problems.append("IOT_API_KEY kosong")
    if problems:
        raise SystemExit(
            "Variabel bermasalah: " + "; ".join(problems)
            + "  (file dibaca: " + str(Path(__file__).with_name(".env")) + ")"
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
            if not res.get("success"):
                # sekali saja per device agar log tidak banjir
                if not cfg.get("_warned"):
                    log.warning("device %s: API menolak %s", dev_id, res)
                    cfg["_warned"] = True
                continue
            cfg.pop("_warned", None)
            result = res.get("result") or []
            status = {item.get("code"): item.get("value") for item in result}
            hit = any(dp in status and _truthy(status[dp]) for dp in dps)
            if hit and now - last_fire.get(dev_id, 0) > DEDUP_SEC:
                last_fire[dev_id] = now
                _send_panic(cfg)
        time.sleep(POLL_SEC)


if __name__ == "__main__":
    if "--probe" in sys.argv:
        if not (CID and CSEC):
            raise SystemExit("Isi TUYA_ACCESS_ID/SECRET dulu di .env, baru --probe")
        probe()
    else:
        main()
