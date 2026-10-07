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
# Polling 2 dtk = ±86.400 req/hari utk 2 device — kuota trial IoT Core
# (10k–50k/bln) habis dalam hitungan jam (insiden 2026-10-05). 5 dtk aman:
# DP sos_state bertahan ±10 dtk sehingga SOS tetap tertangkap (delay ≤5 dtk).
POLL_SEC = float(os.getenv("TUYA_POLL_SECONDS", "5"))
DEDUP_SEC = float(os.getenv("SOS_DEDUP_SECONDS", "15"))
API_TIMEOUT = float(os.getenv("TUYA_HTTP_TIMEOUT", "10"))
# Saat kuota trial habis (code 28841004) polling mundur perlahan agar request
# yang gagal tidak membakar sisa kuota; pulih otomatis begitu kuota
# diperpanjang (Extend Trial Period di console) — tanpa restart service.
QUOTA_CODE = 28841004
QUOTA_BACKOFF_SEC = float(os.getenv("TUYA_QUOTA_BACKOFF_SECONDS", "300"))
QUOTA_BACKOFF_MAX_SEC = 1800.0
# Interval kirim baterai ke iot-bridge (DP "battery_percentage"). 0 = matikan.
BATTERY_PUSH_SEC = float(os.getenv("TUYA_BATTERY_PUSH_SECONDS", "300"))
# Kode DP baterai yang dicoba berurutan (cukup umum di device Tuya).
BATTERY_DPS = [d.strip() for d in os.getenv("TUYA_BATTERY_DPS", "battery_percentage").split(",") if d.strip()]

_token = {"value": "", "exp": 0.0}


def _backoff(poll_sec: float, quota_streak: int, error_streak: int) -> float:
    """Durasi sleep round berikutnya: mundur saat API menolak agar kuota trial
    (sangat kecil) tidak terbakar oleh request yang memang sudah pasti gagal.

    - kuota habis (quota_streak>0): QUOTA_BACKOFF_SEC -> x2 tiap round, maks 30 mnt
    - error lain  (error_streak>0): poll_sec x2 tiap round, maks 60 dtk
    """
    if quota_streak > 0:
        return min(QUOTA_BACKOFF_SEC * (2 ** min(quota_streak - 1, 3)), QUOTA_BACKOFF_MAX_SEC)
    if error_streak > 0:
        return min(poll_sec * (2 ** min(error_streak, 4)), 60.0)
    return poll_sec


def _extract_battery(status: dict):
    """Ambil level baterai dari DP status Tuya; None bila tidak tersedia.

    Beberapa device memakai nilai 0-4 (enum baterai) atau "low" — hanya
    nilai numerik persentase 0-100 yang dipakai.
    """
    for dp in BATTERY_DPS:
        v = status.get(dp)
        if isinstance(v, bool):
            continue
        if isinstance(v, (int, float)) and 0 <= v <= 100:
            return int(v)
    return None


def _string_to_sign(method: str, uri_with_qs: str, body) -> str:
    content = json.dumps(body) if body else ""
    content_hash = hashlib.sha256(content.encode("utf8")).hexdigest().lower()
    return f"{method}\n{content_hash}\n\n{uri_with_qs}"


def _signed_headers(method: str, path: str, params: dict | None = None,
                    body=None, with_token: bool = True, token: str | None = None) -> tuple[dict, str]:
    uri = path
    if params:
        qs = "&".join(f"{k}={params[k]}" for k in sorted(params))
        uri = f"{path}?{qs}"
    t = str(int(time.time() * 1000))
    if token is not None:
        tok = token
    else:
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


def _token_at(base: str) -> dict:
    """Ambil token dari satu DC spesifik ( utk --probe/--devices )."""
    headers, uri = _signed_headers("GET", "/v1.0/token", params={"grant_type": "1"},
                                   with_token=False)
    r = requests.get(base + uri, headers=headers, timeout=API_TIMEOUT)
    return r.json()


def _devices_at(base: str, token: str) -> list:
    """Daftar device project di DC tsb: [(id, name, category), ...] atau [].
    NB: parameter pagination Tuya = page_no (bukan page_num)."""
    path, params = "/v1.0/devices", {"page_no": "1", "page_size": "100"}
    try:
        headers, uri = _signed_headers("GET", path, params=params, token=token)
        d = requests.get(base + uri, headers=headers, timeout=API_TIMEOUT).json()
    except Exception:
        return []
    if not d.get("success"):
        return []
    res = d.get("result") or {}
    items = res.get("list") if isinstance(res, dict) else res
    items = items or []
    out = []
    for it in items:
        if isinstance(it, dict):
            out.append((it.get("uuid") or it.get("id") or it.get("device_id") or "?",
                        it.get("name") or "", it.get("category") or ""))
    return out


def watch(dev_id: str) -> None:
    """Cetak setiap perubahan DP pada satu device — tekan tombol SOS untuk
    menemukan kode DP-nya. Ctrl+C untuk berhenti."""
    _get_token()
    log.info("Watch %s — TEKAN TOMBOL SOS sekarang; DP yang berubah = kodenya. Ctrl+C berhenti.", dev_id)
    log.info("CATATAN: Mode --watch hanya menampilkan status DP dan TIDAK mengirimkan event SOS ke dashboard.")
    log.info("Untuk meneruskan SOS ke dashboard, pastikan service berjalan normal (sudo systemctl start tuya-bridge).")
    last: dict = {}
    while True:
        try:
            res = _get(f"/v1.0/devices/{dev_id}/status")
        except Exception as e:
            log.error("query status gagal: %s", e)
            time.sleep(2)
            continue
        if not res.get("success"):
            if res.get("code") == QUOTA_CODE:
                log.error("Kuota trial Tuya habis (28841004). Perpanjang: console "
                          "iot.tuya.com -> Cloud -> Services -> IoT Core -> Extend Trial Period.")
                return
            log.error("API menolak: %s", res)
            log.error("Cek: device_id benar? device sudah 'Associate' ke project ini? "
                      "API 'Query Device Status' sudah di-grant di API Explorer?")
            return
        status = {i.get("code"): i.get("value") for i in (res.get("result") or [])}
        if not last:
            log.info("DP awal: %s", status)
        for k, v in status.items():
            if k in last and last[k] != v:
                log.info(">>> DP BERUBAH: %s = %r (sebelumnya %r)", k, v, last[k])
            last[k] = v
        time.sleep(1)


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


def _all_endpoints() -> dict:
    """cn/us/eu/in + TUYA_API_BASE custom (label '*')."""
    endpoints = dict(API_ENDPOINTS)
    custom = (os.getenv("TUYA_API_BASE", "") or "").strip().rstrip("/")
    if custom:
        endpoints["*"] = custom
    return endpoints


def probe() -> None:
    """Coba token ke SEMUA endpoint resmi (+TUYA_API_BASE bila diisi)."""
    print(f"Probe — AccessId: {len(CID)} karakter, AccessSecret: {len(CSEC)} karakter "
          "(normal: id 20, secret 32; kalau pendek/berisi '*' berarti ter-paste tersensor)")
    print("Kirim token ke data center:")
    any_ok = False
    for reg, base in _all_endpoints().items():
        try:
            d = _token_at(base)
            if d.get("success"):
                any_ok = True
                msg = "TOKEN OK  <-- pakai TUYA_REGION=" + reg if reg != "*" else \
                      "TOKEN OK  <-- TUYA_API_BASE sudah benar, jalankan tanpa --probe"
            elif d.get("code") == 2009:
                msg = "2009 clientId unknown DC ini (project bukan di sini / id salah ketik)"
            else:
                msg = f"ditolak (code {d.get('code')}: {d.get('msg')})"
        except Exception as e:
            msg = f"tidak terjangkau ({type(e).__name__})"
        label = f"{reg:3s}" if reg != "*" else "bse"
        print(f"  {label} {base:34s} {msg}")
    if not any_ok:
        print("\nBelum ada yang cocok. Dua kemungkinan:\n"
              "  1) AccessId/Secret di .env tidak PERSIS sama dengan di console\n"
              "     (jangan copy dari chat yang sudah disensor! buka iot.tuya.com ->\n"
              "     Cloud -> Development -> project -> salin ulang Access ID/Secret).\n"
              "  2) Project di Data Center selain cn/us/eu/in (mis. Asia\n"
              "     Pacific/Singapore — default akun Smart Life Indonesia). Solusinya:\n"
              "     di project tsb buka **API Explorer**, lihat URL server yang\n"
              "     tertera untuk project kamu, lalu tambahkan di .env:\n"
              "         TUYA_API_BASE=https://<url-dari-console>\n"
              "     dan jalankan lagi: python tuya_bridge.py --probe")
    else:
        print("\nTOKEN valid. Lanjut cek lokasi DEVICE (DC mana yang berisi gelangmu):\n"
              "  venv/bin/python tuya_bridge.py --devices")


def devices_probe() -> None:
    """Di setiap DC yang token-nya valid, tanyakan daftar device project.
    DC yang mengembalikan device = TUYA_REGION yang benar."""
    found_any = False
    for reg, base in _all_endpoints().items():
        try:
            d = _token_at(base)
        except Exception:
            continue
        if not d.get("success"):
            continue
        token = d["result"]["access_token"]
        devices = _devices_at(base, token)
        if devices:
            found_any = True
            label = f"TUYA_REGION={reg}" if reg != "*" else "TUYA_API_BASE (custom)"
            print(f"[{reg}] {base} -> {len(devices)} device   <== {label}")
            for dev_id, name, cat in devices:
                print(f"      id={dev_id}  name={name!r}  category={cat}")
        else:
            print(f"[{reg}] {base} -> token OK tapi daftar device KOSONG "
                  "(bukan DC tempat device berada, atau device belum di-authorize ke project)")
    if not found_any:
        print("\nDevice tidak ditemukan di DC manapun yang token-nya valid. Pastikan di console:\n"
              "  Cloud -> Development -> project -> Devices -> device (gelang & gateway)\n"
              "  sudah 'Authorized' ke project ini, dan pairing Smart Life-nya sudah selesai.")


def _truthy(v) -> bool:
    if v is True:
        return True
    if isinstance(v, (int, float)):
        return v > 0
    if isinstance(v, str):
        s = v.strip().lower()
        if s in ("true", "1", "alarm", "sos", "panic", "emergency", "pressed", "click", "single_click", "open", "active"):
            return True
        if s in ("false", "0", "normal", "idle", "close", "closed", "off", "cancel", "", "none"):
            return False
        # String non-kosong selain falsy dianggap bernilai aktif/terpicu
        return bool(s)
    return False


def _send_panic(cfg: dict, battery: int | None = None) -> None:
    body = {
        "device_id": cfg["mac"],                      # WAJIB == iot_devices.device_mac (lowercase)
        "jamaah_id": cfg.get("jamaah_id") or "tuya-bridge",  # identitas DB dipakai bridge
        "latitude": float(cfg.get("lat", 0)),
        "longitude": float(cfg.get("lng", 0)),
    }
    if battery is not None:
        body["battery_level"] = battery               # DP battery_percentage (opsional)
    try:
        r = requests.post(BRIDGE + "/api/v1/iot/panic",
                          headers={"X-API-Key": BRIDGE_KEY, "Content-Type": "application/json"},
                          json=body, timeout=15)
        log.info("SOS %s -> bridge HTTP %s: %s", cfg["mac"], r.status_code, r.text[:300])
    except requests.exceptions.RequestException as e:
        log.error("SOS %s GAGAL dikirim ke bridge: %s", cfg["mac"], e)


def _push_battery(mac: str, battery: int | None) -> bool:
    """Kirim level baterai gelang ke iot-bridge (endpoint /api/v1/iot/battery).

    Return True bila terkirim (untuk throttling interval). Baterai kosong
    (DP tidak tersedia) dianggap 'terkirim' agar tidak di-spam tiap poll.
    """
    if battery is None:
        return True
    try:
        r = requests.post(BRIDGE + "/api/v1/iot/battery",
                          headers={"X-API-Key": BRIDGE_KEY, "Content-Type": "application/json"},
                          json={"device_id": mac, "battery_level": battery}, timeout=15)
        if r.status_code == 200:
            log.info("Baterai %s = %d%% -> bridge OK", mac, battery)
            return True
        log.error("Baterai %s -> bridge HTTP %s: %s", mac, r.status_code, r.text[:200])
    except requests.exceptions.RequestException as e:
        log.error("Baterai %s GAGAL dikirim ke bridge: %s", mac, e)
    return False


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
    last_battery_push = {}
    last_status = {}
    quota_streak = 0
    error_streak = 0
    last_quota_notice = 0.0
    log.info("Mulai polling %d device tiap %.1fs (baterai tiap %.0fs)",
             len(DEVICES), POLL_SEC, BATTERY_PUSH_SEC or -1)
    if POLL_SEC < 3:
        log.warning("TUYA_POLL_SECONDS=%.1f (<3 dtk) = ±%d req/hari/device — kuota trial "
                    "IoT Core (10k–50k/bln) habis dalam hitungan jam. Disarankan >= 5 dtk.",
                    POLL_SEC, int(86400 / POLL_SEC))
    while True:
        now = time.time()
        round_quota = False
        round_error = False
        for dev_id, cfg in DEVICES.items():
            dps = [d.strip() for d in str(cfg.get("dp", "sos_state,emergency_event,sos")).split(",") if d.strip()]
            try:
                res = _get(f"/v1.0/devices/{dev_id}/status")
            except Exception:
                log.exception("poll %s gagal", dev_id)
                round_error = True
                continue
            if not res.get("success"):
                if res.get("code") == QUOTA_CODE:
                    round_quota = True
                # sekali saja per device agar log tidak banjir
                if not cfg.get("_warned"):
                    log.warning("device %s: API menolak %s", dev_id, res)
                    cfg["_warned"] = True
                continue
            cfg.pop("_warned", None)
            result = res.get("result") or []
            status = {item.get("code"): item.get("value") for item in result}
            if dev_id in last_status:
                for k, v in status.items():
                    if last_status[dev_id].get(k) != v:
                        log.info("Perubahan DP %s: %s = %r (sebelumnya %r)", dev_id, k, v, last_status[dev_id].get(k))
            last_status[dev_id] = status

            battery = _extract_battery(status)
            # Laporan baterai berkala -> iot_devices.battery_level (dashboard)
            if (BATTERY_PUSH_SEC > 0 and battery is not None
                    and now - last_battery_push.get(dev_id, 0) >= BATTERY_PUSH_SEC):
                if _push_battery(cfg["mac"], battery):
                    last_battery_push[dev_id] = now
            hit = any(dp in status and _truthy(status[dp]) for dp in dps)
            if hit:
                triggered_dp = [dp for dp in dps if dp in status and _truthy(status[dp])]
                if now - last_fire.get(dev_id, 0) > DEDUP_SEC:
                    last_fire[dev_id] = now
                    log.info("DP SOS aktif pada %s (%s): %s -> kirim panic", dev_id, cfg.get("mac"), triggered_dp)
                    _send_panic(cfg, battery)
                else:
                    log.debug("DP SOS aktif pada %s terabaikan (debounce dedup %.1fs)", dev_id, DEDUP_SEC)
        if round_quota:
            quota_streak += 1
            error_streak = 0
        elif round_error:
            error_streak += 1
            quota_streak = 0
        else:
            quota_streak = 0
            error_streak = 0
        sleep_s = _backoff(POLL_SEC, quota_streak, error_streak)
        if round_quota and now - last_quota_notice >= 1800:
            log.error("KUOTA TUYA HABIS (code %d: IoT Core trial quota is exhausted). Polling "
                      "mundur ke tiap %.0f dtk (maks %.0f dtk) agar kuota tidak terbakar; pulih "
                      "otomatis tanpa restart begitu kuota kembali. Solusi: console iot.tuya.com "
                      "-> Cloud -> Services -> IoT Core -> Extend Trial Period (gratis), atau "
                      "buat Cloud Project baru; opsional TUYA_POLL_SECONDS>=5 & "
                      "TUYA_QUOTA_BACKOFF_SECONDS di .env.",
                      QUOTA_CODE, sleep_s, QUOTA_BACKOFF_MAX_SEC)
            last_quota_notice = now
        time.sleep(sleep_s)


if __name__ == "__main__":
    if "--watch" in sys.argv:
        idx = sys.argv.index("--watch")
        if idx + 1 >= len(sys.argv):
            raise SystemExit("Pakai: python tuya_bridge.py --watch <DEVICE_ID>")
        watch(sys.argv[idx + 1])
    elif "--devices" in sys.argv:
        if not (CID and CSEC):
            raise SystemExit("Isi TUYA_ACCESS_ID/SECRET dulu di .env, baru --devices")
        devices_probe()
    elif "--probe" in sys.argv:
        if not (CID and CSEC):
            raise SystemExit("Isi TUYA_ACCESS_ID/SECRET dulu di .env, baru --probe")
        probe()
    else:
        main()
