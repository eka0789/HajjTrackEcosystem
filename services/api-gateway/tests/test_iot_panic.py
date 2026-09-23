"""
Unit tests for API Gateway - IoT Panic Endpoint (SOS flow)

Covers the durable SOS panic flow:
- jamaah identity is resolved server-side (client-supplied jamaah_id is ignored)
- incident is persisted to `incidents` synchronously
- 200 only after a confirmed insert; 503 when the write fails
- MQTT publish is best-effort background work (never loses the SOS)
"""

import pytest
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

from main import app
from dependencies.auth import get_current_user, UserSchema


# ---------------------------------------------------------------------------
# Test doubles
# ---------------------------------------------------------------------------

class FakeSupabase:
    """
    Stand-in for the supabase-py Client used by routers.iot.

    Queue the result of each `execute()` via `results`. A queue item may be:
      - a list -> returned as `Mock(data=item)`
      - an Exception instance (or instance of Exception subclass) -> raised
    """

    def __init__(self):
        self.results = []
        self.calls = []

    # -- entry point ---------------------------------------------------------
    def table(self, name):
        return _QueryBuilder(self, table=name)

    # -- introspection helpers -----------------------------------------------
    def insert_payloads(self):
        return [c["payload"] for c in self.calls if c["op"] == "insert"]

    def eq_filters(self):
        return [(c["col"], c["val"]) for c in self.calls if c["op"] == "eq"]


class _QueryBuilder:
    """Fluent builder mirroring the supabase-py query chain."""

    def __init__(self, client: FakeSupabase, table: str):
        self._client = client
        self._table = table
        self._op = None
        self._payload = None

    # -- operations ----------------------------------------------------------
    def select(self, *cols):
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

    # -- filters / modifiers ---------------------------------------------------
    def eq(self, col, val):
        self._client.calls.append({"op": "eq", "col": col, "val": val, "table": self._table})
        return self

    def limit(self, n):
        return self

    # -- terminal --------------------------------------------------------------
    def execute(self):
        self._client.calls.append(
            {"op": self._op, "payload": self._payload, "table": self._table}
        )
        if not self._client.results:
            raise AssertionError(
                "FakeSupabase: execute() called but `results` queue is empty"
            )
        item = self._client.results.pop(0)
        if isinstance(item, Exception):
            raise item
        return Mock(data=item)


JAMAAH_ID = "j-22222222-2222-2222-2222-222222222221"
TENANT_ID = "t-11111111-1111-1111-1111-111111111111"
INCIDENT_ID = "i-aaaaaaaa-bbbb-cccc-dddd-000000000001"
LAT, LNG = 21.422487, 39.826206
PANIC_BODY = {"device_id": "HC-GLG-8821", "latitude": LAT, "longitude": LNG}


def _user(tenant_id=TENANT_ID) -> UserSchema:
    return UserSchema(
        id="u-11111111-aaaa-bbbb-cccc-111111111111",
        email="jamaah@test.hajjtrack.com",
        role="jamaah",
        tenant_id=tenant_id,
    )


def _incident_row():
    return {
        "id": INCIDENT_ID,
        "status": "open",
        "created_at": "2026-09-09T07:00:00+00:00",
    }


@pytest.fixture
def authed_client():
    """TestClient with get_current_user overridden to a tenant-bound jamaah."""
    user = _user()
    app.dependency_overrides[get_current_user] = lambda: user
    yield TestClient(app)
    app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture
def sb():
    """Fresh FakeSupabase patched into routers.iot for each test."""
    fake = FakeSupabase()
    with patch("routers.iot.supabase_client", fake):
        yield fake


def _ok_results(fake: FakeSupabase):
    fake.results = [
        [{"id": JAMAAH_ID}],   # jamaah_profiles lookup
        [_incident_row()],     # incidents insert
    ]


# ---------------------------------------------------------------------------
# Happy path
# ---------------------------------------------------------------------------

@pytest.mark.unit
class TestPanicHappyPath:
    def test_panic_persists_incident_and_returns_200(self, authed_client, sb):
        _ok_results(sb)

        resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        assert resp.status_code == 200
        body = resp.json()
        assert body["success"] is True
        assert body["data"]["incident_id"] == INCIDENT_ID
        assert body["data"]["status"] == "open"

        # Exactly one insert, into the incidents table, with the right fields
        inserts = sb.insert_payloads()
        assert len(inserts) == 1
        payload = inserts[0]
        assert payload["jamaah_id"] == JAMAAH_ID
        assert payload["tenant_id"] == TENANT_ID
        assert payload["reported_by"] == "u-11111111-aaaa-bbbb-cccc-111111111111"
        assert payload["jenis"] == "panic"
        assert payload["status"] == "open"
        assert payload["lokasi_lat"] == LAT
        assert payload["lokasi_lng"] == LNG

        # jamaah lookup must be filtered by the authenticated user's id
        assert ("user_id", "u-11111111-aaaa-bbbb-cccc-111111111111") in sb.eq_filters()

    def test_panic_ignores_client_supplied_jamaah_id(self, authed_client, sb):
        _ok_results(sb)

        resp = authed_client.post(
            "/api/v1/iot/panic",
            json={**PANIC_BODY, "jamaah_id": "SPOOFED-JAMAAH-ID"},
        )

        assert resp.status_code == 200
        payload = sb.insert_payloads()[0]
        assert payload["jamaah_id"] == JAMAAH_ID  # resolved server-side

    def test_panic_returns_incident_metadata(self, authed_client, sb):
        _ok_results(sb)

        resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        data = resp.json()["data"]
        assert data["incident_id"] == INCIDENT_ID
        assert data["created_at"] == "2026-09-09T07:00:00+00:00"


# ---------------------------------------------------------------------------
# Failure paths — never fake success
# ---------------------------------------------------------------------------

@pytest.mark.unit
class TestPanicFailures:
    def test_panic_503_when_insert_raises(self, authed_client, sb):
        sb.results = [
            [{"id": JAMAAH_ID}],
            RuntimeError("insert failed"),
        ]

        resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        assert resp.status_code == 503
        assert "Gagal" in resp.json()["detail"]

    def test_panic_503_when_insert_returns_no_rows(self, authed_client, sb):
        sb.results = [
            [{"id": JAMAAH_ID}],
            [],  # insert produced no row -> must NOT be treated as success
        ]

        resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        assert resp.status_code == 503

    def test_panic_404_when_jamaah_profile_missing(self, authed_client, sb):
        sb.results = [[]]  # empty jamaah lookup

        resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        assert resp.status_code == 404
        assert sb.insert_payloads() == []  # nothing written

    def test_panic_403_when_user_has_no_tenant(self, authed_client, sb):
        # tenant-less user — override the shared fixture's user
        app.dependency_overrides[get_current_user] = lambda: _user(tenant_id=None)
        try:
            resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)
        finally:
            app.dependency_overrides[get_current_user] = lambda: _user()

        assert resp.status_code == 403
        assert sb.insert_payloads() == []

    def test_panic_422_on_invalid_coordinates(self, authed_client, sb):
        resp = authed_client.post(
            "/api/v1/iot/panic",
            json={"device_id": "x", "latitude": 999, "longitude": LNG},
        )

        assert resp.status_code == 422

    def test_panic_503_when_database_unavailable(self, authed_client):
        with patch("routers.iot.supabase_client", None):
            resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        assert resp.status_code == 503


# ---------------------------------------------------------------------------
# MQTT decoupling — broker outage must never lose the SOS
# ---------------------------------------------------------------------------

@pytest.mark.unit
class TestPanicMqttDecoupling:
    def test_publish_panic_mqtt_swallows_broker_errors(self):
        """Direct unit test: broker exceptions must not propagate."""
        from routers.iot import publish_panic_mqtt

        with patch("routers.iot.publish.single", side_effect=Exception("broker down")), \
             patch("routers.iot.MQTT_BROKER", "broker"), \
             patch("routers.iot.MQTT_USERNAME", "u"), \
             patch("routers.iot.MQTT_PASSWORD", "p"):
            # Must not raise
            publish_panic_mqtt({"device_id": "d", "jamaah_id": "j"})

    def test_publish_panic_mqtt_noop_when_unconfigured(self):
        from routers.iot import publish_panic_mqtt

        with patch("routers.iot.MQTT_BROKER", ""), \
             patch("routers.iot.MQTT_USERNAME", ""), \
             patch("routers.iot.MQTT_PASSWORD", ""), \
             patch("routers.iot.publish.single") as mocked_single:
            publish_panic_mqtt({"device_id": "d", "jamaah_id": "j"})

        mocked_single.assert_not_called()

    def test_panic_succeeds_with_mqtt_publish_mocked(self, authed_client, sb):
        """End-to-end through the route with MQTT mocked out."""
        _ok_results(sb)

        with patch("routers.iot.publish_panic_mqtt") as mocked_publish:
            resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        assert resp.status_code == 200
        mocked_publish.assert_called_once()
        mqtt_payload = mocked_publish.call_args[0][0]
        assert mqtt_payload["incident_id"] == INCIDENT_ID
        assert mqtt_payload["event"] == "panic_alert"
        assert mqtt_payload["location"] == {"lat": LAT, "lng": LNG}


# ---------------------------------------------------------------------------
# Rate limiting — 5/minute per client on the SOS endpoint
# ---------------------------------------------------------------------------

@pytest.mark.unit
class TestPanicRateLimit:
    def test_panic_rate_limited_after_five_requests(self):
        """
        6th panic request from the same IP within a minute -> 429.
        Uses a mocked Supabase so no DB is touched; requests fail fast.
        """
        from slowapi.middleware import SlowAPIMiddleware  # noqa: F401  (ensure app wiring is importable)

        fake = FakeSupabase()
        # Every lookup succeeds, every insert fails fast (no incident rows)
        fake.results = [[{"id": JAMAAH_ID}], RuntimeError("nope")] * 10

        with patch("routers.iot.supabase_client", fake):
            # Fresh user override so this test owns its auth state
            app.dependency_overrides[get_current_user] = lambda: _user()
            try:
                statuses = [
                    TestClient(app)
                    .post(
                        "/api/v1/iot/panic",
                        json=PANIC_BODY,
                        headers={"X-Forwarded-For": "203.0.113.77"},
                    )
                    .status_code
                    for _ in range(6)
                ]
            finally:
                app.dependency_overrides.pop(get_current_user, None)

        assert 429 in statuses


# ---------------------------------------------------------------------------
# Pemisahan SOS: sumber insiden (mobile vs wearable) + GPS opsional
# ---------------------------------------------------------------------------

@pytest.mark.unit
class TestPanicSourceAndOptionalGps:
    def test_incident_tagged_source_mobile(self, authed_client, sb):
        """SOS aplikasi harus tercatat source='mobile' — terpisah dari gelang."""
        _ok_results(sb)

        resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        assert resp.status_code == 200
        assert sb.insert_payloads()[0]["source"] == "mobile"

    def test_mqtt_payload_tagged_source_mobile(self, authed_client, sb):
        _ok_results(sb)

        with patch("routers.iot.publish_panic_mqtt") as mocked_publish:
            resp = authed_client.post("/api/v1/iot/panic", json=PANIC_BODY)

        assert resp.status_code == 200
        assert mocked_publish.call_args[0][0]["source"] == "mobile"

    def test_panic_succeeds_without_gps(self, authed_client, sb):
        """GPS gagal/ditolak pengguna TIDAK boleh memblokir tombol SOS."""
        _ok_results(sb)

        resp = authed_client.post(
            "/api/v1/iot/panic", json={"device_id": "PHONE_ANDROID_TEST"}
        )

        assert resp.status_code == 200
        payload = sb.insert_payloads()[0]
        assert payload["lokasi_lat"] is None
        assert payload["lokasi_lng"] is None

    def test_mqtt_location_empty_without_gps(self, authed_client, sb):
        """Konsumen MQTT tidak boleh berasumsi koordinat selalu ada."""
        _ok_results(sb)

        with patch("routers.iot.publish_panic_mqtt") as mocked_publish:
            resp = authed_client.post(
                "/api/v1/iot/panic", json={"device_id": "PHONE_ANDROID_TEST"}
            )

        assert resp.status_code == 200
        assert mocked_publish.call_args[0][0]["location"] == {}

    def test_panic_422_when_only_one_coordinate(self, authed_client, sb):
        """Setengah koordinat menyesatkan petugas — harus 422, tidak ditulis."""
        resp = authed_client.post(
            "/api/v1/iot/panic",
            json={"device_id": "x", "latitude": LAT},
        )

        assert resp.status_code == 422
        assert sb.insert_payloads() == []
