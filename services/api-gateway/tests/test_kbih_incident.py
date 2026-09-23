"""
Isolasi reset `iot_devices.is_panic` antara SOS aplikasi dan SOS gelang.

`is_panic` adalah state fisik GELANG, jadi hanya boleh di-reset oleh insiden
dari sumber wearable. Insiden SOS aplikasi mobile tidak boleh menyentuhnya.
"""

import pytest
from unittest.mock import patch

from fastapi.testclient import TestClient

from main import app
from dependencies.auth import get_current_user, UserSchema
from routers.kbih import is_wearable_incident
from tests.test_iot_panic import FakeSupabase


ADMIN = UserSchema(
    id="u-admin-11111111-aaaa-bbbb-cccc-111111111111",
    email="admin@test.hajjtrack.com",
    role="kbih_admin",
    tenant_id="t-11111111-1111-1111-1111-111111111111",
)

INCIDENT_ID = "i-aaaaaaaa-bbbb-cccc-dddd-000000000001"
JAMAAH_ID = "j-22222222-2222-2222-2222-222222222221"


@pytest.mark.unit
class TestIsWearableIncident:
    def test_source_wearable(self):
        assert is_wearable_incident({"source": "wearable"}) is True

    def test_source_mobile(self):
        assert is_wearable_incident({"source": "mobile"}) is False

    def test_legacy_gelang_deskripsi(self):
        """Baris lama (sebelum kolom source) dikenali dari teks deskripsi."""
        inc = {"source": None, "deskripsi": "SOS dari gelang HajjCare-Link"}
        assert is_wearable_incident(inc) is True

    def test_legacy_mobile_deskripsi(self):
        inc = {"source": None, "deskripsi": "Bantuan Darurat SOS Jamaah"}
        assert is_wearable_incident(inc) is False


def _incident(source):
    return {
        "id": INCIDENT_ID,
        "jamaah_id": JAMAAH_ID,
        "tenant_id": ADMIN.tenant_id,
        "jenis": "panic",
        "status": "open",
        "source": source,
        "deskripsi": "SOS dari gelang HajjCare-Link"
        if source == "wearable"
        else "Bantuan Darurat SOS Jamaah",
    }


def _device_reset_updates(fake: FakeSupabase):
    """Update yang menyentuh kolom is_panic pada tabel iot_devices."""
    return [
        c["payload"]
        for c in fake.calls
        if c.get("op") == "update"
        and c.get("table") == "iot_devices"
        and c.get("payload")
        and "is_panic" in c["payload"]
    ]


@pytest.mark.unit
class TestResolveIncidentDeviceIsolation:
    def _resolve(self, fake: FakeSupabase, incident: dict):
        # select insiden, update insiden, update iot_devices (bila dipanggil)
        fake.results = [[incident], [incident], [{}]]
        app.dependency_overrides[get_current_user] = lambda: ADMIN
        try:
            return TestClient(app).patch(
                f"/api/v1/kbih/incidents/{INCIDENT_ID}",
                json={"status": "resolved"},
            )
        finally:
            app.dependency_overrides.pop(get_current_user, None)

    def test_resolving_mobile_sos_does_not_touch_device(self):
        """SOS aplikasi di-resolve → flag panic GELANG tidak boleh di-reset."""
        fake = FakeSupabase()
        with patch("routers.kbih.supabase_client", fake):
            resp = self._resolve(fake, _incident("mobile"))

        assert resp.status_code == 200
        assert fake.insert_payloads() == []
        assert _device_reset_updates(fake) == []

    def test_resolving_wearable_sos_resets_device(self):
        fake = FakeSupabase()
        with patch("routers.kbih.supabase_client", fake):
            resp = self._resolve(fake, _incident("wearable"))

        assert resp.status_code == 200
        assert _device_reset_updates(fake) == [{"is_panic": False}]
