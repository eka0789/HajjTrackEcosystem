"""
Unit tests for API Gateway - GET /api/v1/jamaah/updates (Kabar Jamaah)

Covers the DB-backed kabar feed:
- auth required, consistent {success, data} envelope
- visibility filter: own-targeted + tenant-wide public rows only
- tenant + profile scoping, newest-first order, limit
- controlled failure: DB down -> 503, never cross-tenant or fake data
"""

import pytest
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

from main import app
from dependencies.auth import get_current_user, UserSchema


class FakeSupabase:
    """Queue-driven stand-in for the supabase-py client used by routers.jamaah."""

    def __init__(self):
        self.results = []
        self.calls = []

    def table(self, name):
        return _QueryBuilder(self, table=name)

    def eq_filters(self):
        return [(c["col"], c["val"]) for c in self.calls if c["op"] == "eq"]

    def or_filters(self):
        return [c["expr"] for c in self.calls if c["op"] == "or"]

    def order_calls(self):
        return [c for c in self.calls if c["op"] == "order"]

    def limit_calls(self):
        return [c for c in self.calls if c["op"] == "limit"]


class _QueryBuilder:
    def __init__(self, client: FakeSupabase, table: str):
        self._client = client
        self._table = table
        self._op = None
        self._payload = None

    def select(self, *cols):
        self._op = "select"
        self._payload = {"columns": cols}
        return self

    def eq(self, col, val):
        self._client.calls.append(
            {"op": "eq", "col": col, "val": val, "table": self._table}
        )
        return self

    def or_(self, expr):
        self._client.calls.append(
            {"op": "or", "expr": expr, "table": self._table}
        )
        return self

    def order(self, col, desc=False):
        self._client.calls.append(
            {"op": "order", "col": col, "desc": desc, "table": self._table}
        )
        return self

    def limit(self, n):
        self._client.calls.append(
            {"op": "limit", "n": n, "table": self._table}
        )
        return self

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


USER_ID = "u-11111111-aaaa-bbbb-cccc-111111111111"
JAMAAH_ID = "j-22222222-2222-2222-2222-222222222221"
TENANT_ID = "t-11111111-1111-1111-1111-111111111111"

UPDATE_ROW = {
    "id": "tu-1",
    "jenis": "kabar",
    "judul": "Jadwal Manasik Akbar",
    "konten": "Berkumpul pukul 08:00 WIB.",
    "lokasi_nama": "Gedung KBIH Al-Amin",
    "foto_urls": None,
    "is_public": True,
    "created_at": "2026-09-20T08:00:00+00:00",
}


def _user(tenant_id=TENANT_ID) -> UserSchema:
    return UserSchema(
        id=USER_ID,
        email="jamaah@test.hajjtrack.com",
        role="jamaah",
        tenant_id=tenant_id,
    )


@pytest.fixture
def authed_client():
    app.dependency_overrides[get_current_user] = lambda: _user()
    yield TestClient(app)
    app.dependency_overrides.pop(get_current_user, None)


@pytest.fixture
def sb():
    fake = FakeSupabase()
    with patch("routers.jamaah.supabase_client", fake):
        yield fake


def _ok_results(fake: FakeSupabase, updates=None):
    fake.results = [
        [{"id": JAMAAH_ID}],  # jamaah_profiles lookup
        updates if updates is not None else [UPDATE_ROW],
    ]


# ---------------------------------------------------------------------------
# Auth + envelope
# ---------------------------------------------------------------------------

@pytest.mark.unit
class TestUpdatesAuthAndEnvelope:
    def test_requires_auth(self):
        resp = TestClient(app).get("/api/v1/jamaah/updates")
        assert resp.status_code == 403  # HTTPBearer: no credentials

    def test_success_envelope_and_fields(self, authed_client, sb):
        _ok_results(sb)

        resp = authed_client.get("/api/v1/jamaah/updates")

        assert resp.status_code == 200
        body = resp.json()
        assert body["success"] is True
        assert isinstance(body["data"], list)
        row = body["data"][0]
        for field in (
            "id", "jenis", "judul", "konten",
            "lokasi_nama", "foto_urls", "is_public", "created_at",
        ):
            assert field in row
        assert row["judul"] == "Jadwal Manasik Akbar"

    def test_empty_list_when_no_updates(self, authed_client, sb):
        _ok_results(sb, updates=[])

        resp = authed_client.get("/api/v1/jamaah/updates")

        assert resp.status_code == 200
        assert resp.json() == {"success": True, "data": []}


# ---------------------------------------------------------------------------
# Visibility / tenant / profile scoping
# ---------------------------------------------------------------------------

@pytest.mark.unit
class TestUpdatesVisibility:
    def test_profile_lookup_scoped_to_user_and_tenant(self, authed_client, sb):
        _ok_results(sb)

        authed_client.get("/api/v1/jamaah/updates")

        profile_tables = [c["table"] for c in sb.calls if c.get("table") == "jamaah_profiles"]
        assert profile_tables, "must look up jamaah_profiles"
        assert ("user_id", USER_ID) in sb.eq_filters()
        assert ("tenant_id", TENANT_ID) in sb.eq_filters()

    def test_updates_filtered_by_tenant(self, authed_client, sb):
        _ok_results(sb)

        authed_client.get("/api/v1/jamaah/updates")

        update_tables = [c for c in sb.calls if c.get("table") == "travel_updates"]
        assert update_tables
        tenant_eqs = [
            c for c in sb.calls
            if c.get("table") == "travel_updates" and c["op"] == "eq"
            and c["col"] == "tenant_id"
        ]
        assert tenant_eqs and tenant_eqs[0]["val"] == TENANT_ID

    def test_visibility_or_filter_targets_self_or_public_null(self, authed_client, sb):
        _ok_results(sb)

        authed_client.get("/api/v1/jamaah/updates")

        ors = [e for e in sb.or_filters()]
        assert ors, "must apply a visibility OR filter"
        expr = ors[0]
        assert f"jamaah_id.eq.{JAMAAH_ID}" in expr
        assert "jamaah_id.is.null" in expr
        assert "is_public.eq.true" in expr

    def test_order_newest_first_and_limit(self, authed_client, sb):
        _ok_results(sb)

        authed_client.get("/api/v1/jamaah/updates")

        orders = sb.order_calls()
        assert orders, "must order results"
        assert orders[0]["col"] == "created_at"
        assert orders[0]["desc"] is True
        limits = [c["n"] for c in sb.limit_calls() if c["table"] == "travel_updates"]
        assert limits and limits[0] == 100

    def test_no_profile_returns_empty_not_other_tenant(self, authed_client, sb):
        sb.results = [[]]  # no jamaah profile for this user

        resp = authed_client.get("/api/v1/jamaah/updates")

        assert resp.status_code == 200
        assert resp.json() == {"success": True, "data": []}
        # Never reach travel_updates without a resolved profile
        assert not [c for c in sb.calls if c.get("table") == "travel_updates"]

    def test_missing_tenant_returns_empty(self, sb):
        app.dependency_overrides[get_current_user] = lambda: _user(tenant_id=None)
        try:
            resp = TestClient(app).get("/api/v1/jamaah/updates")
        finally:
            app.dependency_overrides[get_current_user] = lambda: _user()

        assert resp.status_code == 200
        assert resp.json() == {"success": True, "data": []}
        assert sb.calls == []  # no DB work at all


# ---------------------------------------------------------------------------
# Failure paths — never fake success or leak data
# ---------------------------------------------------------------------------

@pytest.mark.unit
class TestUpdatesFailures:
    def test_503_when_profile_lookup_raises(self, authed_client, sb):
        sb.results = [RuntimeError("db down")]

        resp = authed_client.get("/api/v1/jamaah/updates")

        assert resp.status_code == 503

    def test_503_when_updates_query_raises(self, authed_client, sb):
        sb.results = [
            [{"id": JAMAAH_ID}],
            RuntimeError("db down"),
        ]

        resp = authed_client.get("/api/v1/jamaah/updates")

        assert resp.status_code == 503
        # Failure must not be masked as an empty success payload
        assert "data" not in resp.json()

    def test_503_when_database_unavailable(self, authed_client):
        with patch("routers.jamaah.supabase_client", None):
            resp = authed_client.get("/api/v1/jamaah/updates")

        assert resp.status_code == 503

    def test_dummy_demo_user_gets_empty_list(self, authed_client, sb):
        """Dummy accounts short-circuit to [] without touching travel_updates."""
        app.dependency_overrides[get_current_user] = lambda: UserSchema(
            id="11111111-aaaa-bbbb-cccc-111111111111",
            email="jamaah1@hajjtrack.com",
            role="jamaah",
            tenant_id=TENANT_ID,
        )
        try:
            resp = authed_client.get("/api/v1/jamaah/updates")
        finally:
            app.dependency_overrides[get_current_user] = lambda: _user()

        assert resp.status_code == 200
        assert resp.json() == {"success": True, "data": []}
        assert sb.calls == []
