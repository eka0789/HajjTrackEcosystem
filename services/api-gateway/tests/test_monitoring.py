"""
Endpoint Live Pilgrim Monitoring (spesifikasi §38) — api-gateway.

Cakupan:
- RBAC: hanya kbih_admin / petugas / super_admin dengan tenant (403 lainnya).
- Snapshot live: perakitan pilgrim (device + lokasi terbaru + SOS), koordinat
  invalid dilewati DAN dilog, threshold koneksi configurable.
- Statistik kartu dashboard (Total/Online/Offline/Low Battery/SOS Active).
- Detail jamaah + audit view_sos saat panel emergency terbuka.
- Riwayat lokasi: ownership tenant + filter koordinat invalid.
- Antrian SOS aktif: urut ACTIVE (durasi terpanjang) lalu ACKNOWLEDGED;
  tiap akses diaudit.
- Acknowledge: open -> in_progress (+audit); idempotent; 409 bila resolved.
- Resolve: -> resolved (+audit); reset is_panic HANYA untuk insiden wearable.
"""

import logging
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone

import pytest
from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app
from dependencies.auth import get_current_user, UserSchema
from routers.monitoring import battery_tier, connection_of, is_valid_coord


# ---------------------------------------------------------------------------
# Test double: FakeSupabase dengan rantai in_/order (dibangun sendiri agar
# tes ini independen dari FakeSupabase di test_iot_panic)
# ---------------------------------------------------------------------------

class FakeSupabase:
    def __init__(self):
        self.results = []
        self.calls = []

    def table(self, name):
        return _Builder(self, table=name)

    # -- introspection -------------------------------------------------------
    def inserts_for(self, table):
        return [
            c["payload"] for c in self.calls
            if c.get("op") == "insert" and c.get("table") == table
        ]

    def updates_for(self, table):
        return [
            c["payload"] for c in self.calls
            if c.get("op") == "update" and c.get("table") == table
        ]

    def eq_filters(self):
        return [
            (c["table"], c["col"], c["val"]) for c in self.calls if c.get("op") == "eq"
        ]


class _Builder:
    def __init__(self, client, table):
        self._client = client
        self._table = table
        self._op = None
        self._payload = None

    def select(self, *cols, **kwargs):
        self._op = "select"
        return self

    def insert(self, payload):
        self._op = "insert"
        self._payload = payload
        return self

    def update(self, payload):
        self._op = "update"
        self._payload = payload
        return self

    def eq(self, col, val):
        self._client.calls.append(
            {"op": "eq", "table": self._table, "col": col, "val": val}
        )
        return self

    def in_(self, col, vals):
        self._client.calls.append(
            {"op": "in", "table": self._table, "col": col, "val": list(vals)}
        )
        return self

    def order(self, col, desc=False):
        self._client.calls.append(
            {"op": "order", "table": self._table, "col": col, "desc": desc}
        )
        return self

    def limit(self, n):
        return self

    def execute(self):
        self._client.calls.append(
            {"op": self._op, "table": self._table, "payload": self._payload}
        )
        if not self._client.results:
            raise AssertionError(
                f"FakeSupabase: execute() on {self._table} but results queue empty"
            )
        item = self._client.results.pop(0)
        if isinstance(item, Exception):
            raise item

        class _Res:
            data = None

        res = _Res()
        res.data = item
        return res


# ---------------------------------------------------------------------------
# Fixtures & data
# ---------------------------------------------------------------------------

TENANT = "t-11111111-1111-1111-1111-111111111111"
ADMIN = UserSchema(
    id="u-admin-11111111-aaaa-bbbb-cccc-111111111111",
    email="ops@test.hajjtrack.com",
    role="kbih_admin",
    tenant_id=TENANT,
)
PETUGAS = UserSchema(
    id="u-petugas-11111111-aaaa-bbbb-cccc-111111111111",
    email="petugas@test.hajjtrack.com",
    role="petugas",
    tenant_id=TENANT,
)
JAMAAH_USER = UserSchema(
    id="u-jamaah-11111111-aaaa-bbbb-cccc-111111111111",
    email="jamaah@test.hajjtrack.com",
    role="jamaah",
    tenant_id=TENANT,
)
NO_TENANT_ADMIN = UserSchema(
    id="u-lost-11111111-aaaa-bbbb-cccc-111111111111",
    email="lost@test.hajjtrack.com",
    role="kbih_admin",
    tenant_id=None,
)

J1 = "j-22222222-2222-2222-2222-222222222221"
J2 = "j-22222222-2222-2222-2222-222222222222"
INC = "i-aaaaaaaa-bbbb-cccc-dddd-000000000001"
INC_OPEN_OLD = "i-aaaaaaaa-bbbb-cccc-dddd-000000000002"
INC_ACK = "i-aaaaaaaa-bbbb-cccc-dddd-000000000003"


def _iso(seconds_ago: float) -> str:
    return (datetime.now(timezone.utc) - timedelta(seconds=seconds_ago)).isoformat()


@contextmanager
def as_user(user: UserSchema):
    app.dependency_overrides[get_current_user] = lambda: user
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture
def sb():
    fake = FakeSupabase()
    with patch("routers.monitoring.supabase_client", fake):
        yield fake


# ==============================================================================
# Helper murni
# ==============================================================================

@pytest.mark.unit
class TestDerivationHelpers:
    def test_connection_tiers(self):
        now = 1_000_000.0
        assert connection_of(None, now, 30, 120) == "UNKNOWN"
        assert connection_of(now - 10, now, 30, 120) == "ONLINE"
        assert connection_of(now - 30, now, 30, 120) == "STALE"
        assert connection_of(now - 119, now, 30, 120) == "STALE"
        assert connection_of(now - 120, now, 30, 120) == "OFFLINE"

    def test_battery_tiers(self):
        assert battery_tier(80) == "GOOD"
        assert battery_tier(50) == "GOOD"
        assert battery_tier(30) == "LOW"
        assert battery_tier(19) == "CRITICAL"
        assert battery_tier(None) == "UNKNOWN"
        assert battery_tier("abc") == "UNKNOWN"

    def test_coord_validation(self):
        assert is_valid_coord(21.42, 39.82) is True
        assert is_valid_coord(999, 40) is False
        assert is_valid_coord("abc", 40) is False
        assert is_valid_coord(None, None) is False
        # DECIMAL dari PostgREST bisa berbentuk string numerik
        assert is_valid_coord("21.42", "39.82") is True


# ==============================================================================
# RBAC
# ==============================================================================

@pytest.mark.unit
class TestRbac:
    @pytest.mark.parametrize("path", [
        "/api/v1/admin/monitoring/pilgrims/live",
        "/api/v1/admin/monitoring/statistics",
        "/api/v1/admin/monitoring/sos/active",
    ])
    def test_jamaah_role_forbidden(self, path):
        with as_user(JAMAAH_USER) as client:
            assert client.get(path).status_code == 403

    def test_admin_without_tenant_forbidden(self, sb):
        with as_user(NO_TENANT_ADMIN) as client:
            resp = client.get("/api/v1/admin/monitoring/pilgrims/live")
        assert resp.status_code == 403

    def test_petugas_allowed(self, sb):
        sb.results = [[], [], [], []]
        with as_user(PETUGAS) as client:
            resp = client.get("/api/v1/admin/monitoring/pilgrims/live")
        assert resp.status_code == 200

    def test_tenant_scope_applied_to_every_query(self, sb):
        sb.results = [[], [], [], []]
        with as_user(ADMIN) as client:
            client.get("/api/v1/admin/monitoring/pilgrims/live")
        tenant_filters = [f for f in sb.eq_filters() if f[1] == "tenant_id"]
        assert tenant_filters, "semua query harus difilter tenant_id"
        assert all(f[2] == TENANT for f in tenant_filters)


# ==============================================================================
# Snapshot live
# ==============================================================================

def _live_fixture(sb: FakeSupabase):
    """2 jamaah: J1 online + SOS ACTIVE; J2 offline + baterai 15% + loc invalid."""
    sb.results = [
        # jamaah_profiles (users terkadang object, terkadang array — keduanya wajib terbaca)
        [
            {"id": J1, "nomor_porsi": "1001", "ble_device_id": "HC-1",
             "users": [{"full_name": "Ahmad Dahlan", "phone": "08123"}]},
            {"id": J2, "nomor_porsi": "1002", "ble_device_id": None,
             "users": {"full_name": "Siti Fatimah", "phone": None}},
        ],
        # iot_devices
        [
            {"jamaah_id": J1, "device_mac": "HC-1", "battery_level": 88,
             "last_seen_at": _iso(5), "last_location_name": "Makkah",
             "last_lat": 21.42, "last_lng": 39.82, "is_panic": False, "status": "aktif"},
            {"jamaah_id": J2, "device_mac": "HC-2", "battery_level": 15,
             "last_seen_at": _iso(300), "last_location_name": None,
             "last_lat": 21.40, "last_lng": 39.80, "is_panic": False, "status": "offline"},
        ],
        # location_history (desc): J1 valid; J2 KOORDINAT INVALID — wajib dilewati+dilog
        [
            {"jamaah_id": J1, "latitude": 21.4225, "longitude": 39.8262,
             "battery_level": 87, "recorded_at": _iso(3), "device_id": "PHONE_A"},
            {"jamaah_id": J2, "latitude": 999.0, "longitude": 40.0,
             "battery_level": 15, "recorded_at": _iso(300), "device_id": "HC-2"},
        ],
        # incidents panic aktif
        [
            {"id": INC, "jamaah_id": J1, "status": "open",
             "created_at": _iso(60), "lokasi_lat": 21.4225, "lokasi_lng": 39.8262,
             "acknowledged_at": None, "acknowledged_by": None, "resolved_at": None},
        ],
    ]


@pytest.mark.unit
class TestLiveSnapshot:
    def test_assembles_pilgrims_with_device_location_and_sos(self, sb, caplog):
        _live_fixture(sb)
        with as_user(ADMIN) as client:
            with caplog.at_level(logging.ERROR, logger="API-Gateway-Monitoring"):
                resp = client.get("/api/v1/admin/monitoring/pilgrims/live")

        assert resp.status_code == 200
        data = resp.json()["data"]
        by_id = {p["id"]: p for p in data["pilgrims"]}
        assert set(by_id) == {J1, J2}

        p1 = by_id[J1]
        assert p1["name"] == "Ahmad Dahlan"
        assert p1["connection"] == "ONLINE"
        assert p1["battery"] == 87  # lokasi terbaru menang atas device
        assert p1["lat"] == 21.4225  # sumber PHONE (from_phone)
        assert p1["from_phone"] is True
        assert p1["sos"]["status"] == "ACTIVE"
        assert p1["sos"]["incident_id"] == INC

        p2 = by_id[J2]
        assert p2["name"] == "Siti Fatimah"  # relasi users object juga terbaca
        assert p2["connection"] == "OFFLINE"
        assert p2["battery"] == 15
        assert p2["battery_tier"] == "CRITICAL"
        # Lokasi invalid TIDAK dipakai — fallback ke koordinat device
        assert p2["lat"] == 21.40
        assert p2["sos"] is None

        stats = data["stats"]
        assert stats == {
            "total": 2, "online": 1, "offline": 1,
            "low_battery": 1, "sos_active": 1,
        }
        # Koordinat invalid wajib DATALOG, bukan diam-diam dibuang
        assert "invalid location coords skipped" in caplog.text

    def test_thresholds_configurable_per_request(self, sb):
        profile = [{"id": J1, "nomor_porsi": "1001", "ble_device_id": None,
                    "users": {"full_name": "Ahmad", "phone": None}}]
        device = [{"jamaah_id": J1, "device_mac": None, "battery_level": 90,
                   "last_seen_at": _iso(10), "last_location_name": None,
                   "last_lat": None, "last_lng": None, "is_panic": False, "status": "aktif"}]
        # _fetch_live menjalankan 4 query per request — dua request = 8 execute.
        sb.results = [profile, device, [], [], profile, device, [], []]
        # last_seen 10 detik lalu: default(30/120) -> ONLINE; (5/60) -> STALE
        with as_user(ADMIN) as client:
            default_resp = client.get("/api/v1/admin/monitoring/pilgrims/live")
            tight_resp = client.get(
                "/api/v1/admin/monitoring/pilgrims/live?stale_after=5&offline_after=60"
            )

        assert default_resp.json()["data"]["pilgrims"][0]["connection"] == "ONLINE"
        assert tight_resp.json()["data"]["pilgrims"][0]["connection"] == "STALE"
        # STALE tetap dihitung online pada kartu statistik
        assert tight_resp.json()["data"]["stats"]["online"] == 1

    def test_invalid_threshold_combination_rejected(self, sb):
        with as_user(ADMIN) as client:
            resp = client.get(
                "/api/v1/admin/monitoring/pilgrims/live?stale_after=120&offline_after=60"
            )
        assert resp.status_code == 422

    def test_db_unavailable_returns_503(self):
        with patch("routers.monitoring.supabase_client", None):
            with as_user(ADMIN) as client:
                resp = client.get("/api/v1/admin/monitoring/pilgrims/live")
        assert resp.status_code == 503


# ==============================================================================
# Statistik
# ==============================================================================

@pytest.mark.unit
class TestStatistics:
    def test_statistics_counts(self, sb):
        _live_fixture(sb)
        with as_user(ADMIN) as client:
            resp = client.get("/api/v1/admin/monitoring/statistics")

        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["stats"] == {
            "total": 2, "online": 1, "offline": 1,
            "low_battery": 1, "sos_active": 1,
        }
        assert data["thresholds"]["stale_after_sec"] == 30
        assert data["thresholds"]["offline_after_sec"] == 120


# ==============================================================================
# Detail jamaah
# ==============================================================================

@pytest.mark.unit
class TestPilgrimDetail:
    def _detail_results(self, sb, with_sos=True):
        sb.results = [
            [{"id": J1, "nomor_porsi": "1001", "ble_device_id": "HC-1",
              "users": {"full_name": "Ahmad Dahlan", "phone": "08123"}}],
            [{"jamaah_id": J1, "device_mac": "HC-1", "battery_level": 88,
              "last_seen_at": _iso(5), "last_location_name": "Makkah",
              "last_lat": 21.42, "last_lng": 39.82, "is_panic": False, "status": "aktif"}],
            [{"jamaah_id": J1, "latitude": 21.4225, "longitude": 39.8262,
              "battery_level": 88, "recorded_at": _iso(3), "device_id": "PHONE_A"}],
            (
                [{"id": INC, "jamaah_id": J1, "status": "open",
                  "created_at": _iso(60), "lokasi_lat": 21.4225, "lokasi_lng": 39.8262,
                  "acknowledged_at": None, "acknowledged_by": None, "resolved_at": None}]
                if with_sos else []
            ),
            # audit view_sos (hanya bila SOS aktif)
            [{"id": "a-1"}] if with_sos else [],
        ]

    def test_detail_with_active_sos_audits_view(self, sb):
        self._detail_results(sb, with_sos=True)
        with as_user(ADMIN) as client:
            resp = client.get(f"/api/v1/admin/monitoring/pilgrims/{J1}")

        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["name"] == "Ahmad Dahlan"
        assert data["sos"]["status"] == "ACTIVE"
        audits = sb.inserts_for("audit_logs")
        assert len(audits) == 1
        assert audits[0]["action"] == "view_sos"
        assert audits[0]["entity_id"] == INC
        assert audits[0]["jamaah_id"] == J1

    def test_detail_without_sos_does_not_audit(self, sb):
        self._detail_results(sb, with_sos=False)
        with as_user(ADMIN) as client:
            resp = client.get(f"/api/v1/admin/monitoring/pilgrims/{J1}")

        assert resp.status_code == 200
        assert resp.json()["data"]["sos"] is None
        assert sb.inserts_for("audit_logs") == []

    def test_detail_404_for_other_tenant(self, sb):
        sb.results = [[]]  # ownership lookup kosong
        with as_user(ADMIN) as client:
            resp = client.get(f"/api/v1/admin/monitoring/pilgrims/{J2}")
        assert resp.status_code == 404
        # ownership wajib difilter tenant
        assert ("jamaah_profiles", "tenant_id", TENANT) in sb.eq_filters()


# ==============================================================================
# Riwayat lokasi
# ==============================================================================

@pytest.mark.unit
class TestLocationHistory:
    def test_history_filters_invalid_coords(self, sb):
        sb.results = [
            [{"id": J1}],
            [
                {"latitude": 21.40, "longitude": 39.80, "recorded_at": _iso(300),
                 "battery_level": 90, "accuracy": 5.0, "speed": 1.2},
                {"latitude": 999.0, "longitude": 40.0, "recorded_at": _iso(200),
                 "battery_level": 89, "accuracy": None, "speed": None},
                {"latitude": 21.4225, "longitude": 39.8262, "recorded_at": _iso(60),
                 "battery_level": 88, "accuracy": 3.0, "speed": 0.5},
            ],
        ]
        with as_user(ADMIN) as client:
            resp = client.get(f"/api/v1/admin/monitoring/pilgrims/{J1}/location-history")

        assert resp.status_code == 200
        points = resp.json()["data"]
        assert len(points) == 2  # baris invalid dibuang
        assert points[0]["latitude"] == 21.40  # urut kronologis (asc)
        assert points[-1]["latitude"] == 21.4225

    def test_history_404_without_ownership(self, sb):
        sb.results = [[]]
        with as_user(ADMIN) as client:
            resp = client.get(f"/api/v1/admin/monitoring/pilgrims/{J2}/location-history")
        assert resp.status_code == 404
        assert ("jamaah_profiles", "tenant_id", TENANT) in sb.eq_filters()


# ==============================================================================
# Antrian SOS aktif
# ==============================================================================

def _sos_row(incident_id, status, created_ago, name="Ahmad"):
    return {
        "id": incident_id,
        "jamaah_id": J1,
        "status": status,
        "created_at": _iso(created_ago),
        "acknowledged_at": _iso(created_ago - 10) if status == "in_progress" else None,
        "acknowledged_by": ADMIN.id if status == "in_progress" else None,
        "lokasi_lat": 21.4225,
        "lokasi_lng": 39.8262,
        "lokasi_nama": "Masjidil Haram",
        "deskripsi": "SOS panic",
        "jamaah_profiles": {"users": [{"full_name": name}], "nomor_porsi": "1001"},
    }


@pytest.mark.unit
class TestActiveSos:
    def test_sorted_active_first_then_longest_duration(self, sb):
        sb.results = [
            [
                _sos_row(INC, "open", created_ago=60),        # ACTIVE, 60 dtk
                _sos_row(INC_OPEN_OLD, "open", created_ago=600),  # ACTIVE, 600 dtk
                _sos_row(INC_ACK, "in_progress", created_ago=3600),  # ACKNOWLEDGED
            ],
            [{"id": "a-1"}],  # audit view_sos
        ]
        with as_user(ADMIN) as client:
            resp = client.get("/api/v1/admin/monitoring/sos/active")

        assert resp.status_code == 200
        items = resp.json()["data"]
        assert [i["incident_id"] for i in items] == [INC_OPEN_OLD, INC, INC_ACK]
        assert [i["status"] for i in items] == ["ACTIVE", "ACTIVE", "ACKNOWLEDGED"]
        assert items[0]["name"] == "Ahmad"

    def test_every_access_is_audited(self, sb):
        sb.results = [[], [{"id": "a-1"}]]
        with as_user(ADMIN) as client:
            client.get("/api/v1/admin/monitoring/sos/active")

        audits = sb.inserts_for("audit_logs")
        assert len(audits) == 1
        assert audits[0]["action"] == "view_sos"
        assert audits[0]["metadata"]["scope"] == "active_list"

    def test_tenant_scoped(self, sb):
        sb.results = [[], [{"id": "a-1"}]]
        with as_user(ADMIN) as client:
            client.get("/api/v1/admin/monitoring/sos/active")
        assert ("incidents", "tenant_id", TENANT) in sb.eq_filters()


# ==============================================================================
# Acknowledge
# ==============================================================================

def _open_incident():
    return {
        "id": INC, "jamaah_id": J1, "tenant_id": TENANT, "jenis": "panic",
        "status": "open", "lokasi_lat": 21.4225, "lokasi_lng": 39.8262,
        "created_at": _iso(60),
    }


@pytest.mark.unit
class TestAcknowledge:
    def test_acknowledge_moves_to_in_progress_and_audits(self, sb):
        sb.results = [[_open_incident()], [{}], [{"id": "a-1"}]]
        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/acknowledge")

        assert resp.status_code == 200
        data = resp.json()["data"]
        assert data["sos_status"] == "ACKNOWLEDGED"
        assert data["already_acknowledged"] is False
        assert data["acknowledged_by"] == ADMIN.id

        updates = sb.updates_for("incidents")
        assert len(updates) == 1
        assert updates[0]["status"] == "in_progress"
        assert updates[0]["acknowledged_by"] == ADMIN.id
        assert updates[0]["acknowledged_at"]

        audits = sb.inserts_for("audit_logs")
        assert len(audits) == 1
        assert audits[0]["action"] == "acknowledge_sos"
        assert audits[0]["entity_id"] == INC

    def test_acknowledge_is_idempotent(self, sb):
        incident = _open_incident()
        incident["status"] = "in_progress"
        incident["acknowledged_at"] = _iso(10)
        incident["acknowledged_by"] = ADMIN.id
        sb.results = [[incident]]  # hanya select — tanpa update & audit

        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/acknowledge")

        assert resp.status_code == 200
        assert resp.json()["data"]["already_acknowledged"] is True
        assert sb.updates_for("incidents") == []
        assert sb.inserts_for("audit_logs") == []

    def test_acknowledge_rejected_when_resolved(self, sb):
        incident = _open_incident()
        incident["status"] = "resolved"
        sb.results = [[incident]]

        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/acknowledge")

        assert resp.status_code == 409
        assert sb.updates_for("incidents") == []

    def test_acknowledge_404_unknown_incident(self, sb):
        sb.results = [[]]
        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/acknowledge")
        assert resp.status_code == 404

    def test_acknowledge_404_non_panic_incident(self, sb):
        incident = _open_incident()
        incident["jenis"] = "hilang"
        sb.results = [[incident]]
        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/acknowledge")
        assert resp.status_code == 404
        assert sb.updates_for("incidents") == []

    def test_acknowledge_503_when_update_fails(self, sb):
        sb.results = [[_open_incident()], RuntimeError("db down")]
        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/acknowledge")
        assert resp.status_code == 503
        # Audit tidak boleh tercatat bila aksi gagal
        assert sb.inserts_for("audit_logs") == []


# ==============================================================================
# Resolve — isolasi reset is_panic (wearable ONLY)
# ==============================================================================

def _incident(source, status="in_progress"):
    inc = _open_incident()
    inc["status"] = status
    inc["source"] = source
    inc["deskripsi"] = (
        "SOS dari gelang HajjCare-Link" if source == "wearable"
        else "SOS Panic dari aplikasi mobile"
    )
    return inc


def _device_panic_updates(sb):
    return [
        u for u in sb.updates_for("iot_devices")
        if u and "is_panic" in u
    ]


@pytest.mark.unit
class TestResolve:
    def test_resolve_mobile_sos_does_not_touch_device(self, sb):
        sb.results = [[_incident("mobile")], [{}], [{"id": "a-1"}]]
        with as_user(ADMIN) as client:
            resp = client.post(
                f"/api/v1/admin/monitoring/sos/{INC}/resolve",
                json={"note": "Sudah dievakuasi"},
            )

        assert resp.status_code == 200
        assert resp.json()["data"]["sos_status"] == "RESOLVED"
        assert _device_panic_updates(sb) == []  # gelang TIDAK disentuh

        updates = sb.updates_for("incidents")
        assert updates[0]["status"] == "resolved"
        assert updates[0]["resolved_by"] == ADMIN.id
        assert updates[0]["resolved_notes"] == "Sudah dievakuasi"

        audits = sb.inserts_for("audit_logs")
        assert audits[0]["action"] == "resolve_sos"
        assert audits[0]["metadata"]["note"] == "Sudah dievakuasi"

    def test_resolve_wearable_sos_resets_device_panic(self, sb):
        sb.results = [[_incident("wearable")], [{}], [{}], [{"id": "a-1"}]]
        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/resolve", json={})

        assert resp.status_code == 200
        assert _device_panic_updates(sb) == [{"is_panic": False}]

    def test_resolve_legacy_wearable_via_deskripsi(self, sb):
        inc = _incident(None)
        inc["source"] = None  # baris lama sebelum kolom source ada
        # Legacy: sumber hanya dikenali dari deskripsi yang menyebut gelang
        inc["deskripsi"] = "SOS dari gelang HajjCare-Link"
        sb.results = [[inc], [{}], [{}], [{"id": "a-1"}]]
        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/resolve", json={})

        assert resp.status_code == 200
        assert _device_panic_updates(sb) == [{"is_panic": False}]

    def test_resolve_is_idempotent(self, sb):
        inc = _incident("wearable", status="resolved")
        sb.results = [[inc]]  # tanpa update/audit/reset
        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/resolve", json={})

        assert resp.status_code == 200
        assert resp.json()["data"]["already_resolved"] is True
        assert sb.updates_for("incidents") == []
        assert sb.updates_for("iot_devices") == []
        assert sb.inserts_for("audit_logs") == []

    def test_resolve_404_unknown_incident(self, sb):
        sb.results = [[]]
        with as_user(ADMIN) as client:
            resp = client.post(f"/api/v1/admin/monitoring/sos/{INC}/resolve", json={})
        assert resp.status_code == 404
