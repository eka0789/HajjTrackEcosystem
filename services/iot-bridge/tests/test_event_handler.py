"""
Isolasi sumber SOS pada konsumen MQTT iot-bridge (event_handler).

Dua produsen memakai topik panic yang sama dan payload-nya harus ditangani
BERBEDA:
  - api-gateway (SOS aplikasi mobile) → event "panic_alert" + incident_id
    (insiden sudah disimpan sinkron di api-gateway — jangan di-insert ulang,
    jangan menyentuh `iot_devices.is_panic`).
  - ingest wearable (SOS gelang)      → event "panic_button_pressed" /
    source "wearable" → insert insiden `source='wearable'` bila belum ada,
    lalu tandai `iot_devices.is_panic = true`.
"""

from types import SimpleNamespace
from unittest.mock import patch

import pytest

import event_handler


DEVICE = {"id": "dev-1", "jamaah_id": "jam-1", "tenant_id": "ten-1"}


class _FakeSb:
    def __init__(self, device_row=DEVICE, insert_row=None):
        self.calls = []
        self._device_row = device_row
        self._insert_row = insert_row if insert_row is not None else {"id": "inc-1"}

    def table(self, name):
        return _FakeQuery(self, name)

    def inserts(self):
        return [c for c in self.calls if c[1] == "insert"]

    def updates(self, table):
        return [c for c in self.calls if c[0] == table and c[1] == "update"]


class _FakeQuery:
    def __init__(self, sb, table):
        self._sb = sb
        self._table = table
        self._op = None
        self._payload = None

    def select(self, *args):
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

    def eq(self, *args):
        return self

    def limit(self, *args):
        return self

    def execute(self):
        self._sb.calls.append((self._table, self._op, self._payload))
        if self._op == "select":
            row = self._sb._device_row
            return SimpleNamespace(data=[row] if row else [])
        if self._op == "insert":
            return SimpleNamespace(data=[self._sb._insert_row])
        return SimpleNamespace(data=[{}])


@pytest.mark.unit
class TestMobilePanicIsolation:
    """SOS aplikasi: insiden sudah ada di api-gateway — konsumen tidak boleh
    menggandakan insiden maupun mengubah state gelang."""

    def test_panic_alert_from_app_does_not_insert_incident(self):
        sb = _FakeSb()
        payload = {
            "event": "panic_alert",
            "source": "mobile",
            "incident_id": "inc-from-gateway",
            "device_id": "PHONE_ANDROID_TEST",
            "jamaah_id": "jam-1",
            "location": {},
        }
        with patch("event_handler.get_supabase_client", return_value=sb):
            assert event_handler.handle_panic(payload) is True

        assert sb.inserts() == []

    def test_panic_alert_from_app_does_not_touch_bracelet_flag(self):
        sb = _FakeSb()
        payload = {
            "event": "panic_alert",
            "source": "mobile",
            "incident_id": "inc-from-gateway",
            "device_id": "HC-GLG-8821",  # sekali pun device cocok, tetap no-op
            "jamaah_id": "jam-1",
            "location": {},
        }
        with patch("event_handler.get_supabase_client", return_value=sb):
            event_handler.handle_panic(payload)

        assert sb.updates("iot_devices") == []


@pytest.mark.unit
class TestWearablePanicIsolation:
    """SOS gelang: punya insiden sendiri (source='wearable') dan menjadi satu-satunya
    sumber yang boleh menyalakan `iot_devices.is_panic`."""

    def test_panic_without_incident_id_inserts_wearable_incident(self):
        sb = _FakeSb()
        payload = {
            "event": "panic_button_pressed",
            "device_id": "HC-GLG-8821",
            "jamaah_id": "jam-1",
            "location": {"lat": -6.2, "lng": 106.8},
        }
        with patch("event_handler.get_supabase_client", return_value=sb):
            assert event_handler.handle_panic(payload) is True

        inserts = sb.inserts()
        assert len(inserts) == 1
        assert inserts[0][0] == "incidents"
        assert inserts[0][2]["source"] == "wearable"
        assert inserts[0][2]["deskripsi"] == "SOS dari gelang HajjCare-Link"

    def test_panic_with_incident_id_is_not_inserted_twice(self):
        sb = _FakeSb()
        payload = {
            "event": "panic_button_pressed",
            "source": "wearable",
            "incident_id": "inc-from-ingest",
            "device_id": "HC-GLG-8821",
            "jamaah_id": "jam-1",
            "location": {"lat": -6.2, "lng": 106.8},
        }
        with patch("event_handler.get_supabase_client", return_value=sb):
            event_handler.handle_panic(payload)

        assert sb.inserts() == []

    def test_panic_marks_bracelet_flag(self):
        sb = _FakeSb()
        payload = {
            "event": "panic_button_pressed",
            "device_id": "HC-GLG-8821",
            "jamaah_id": "jam-1",
            "location": {"lat": -6.2, "lng": 106.8},
        }
        with patch("event_handler.get_supabase_client", return_value=sb):
            event_handler.handle_panic(payload)

        updates = sb.updates("iot_devices")
        assert updates and updates[0][2] == {"is_panic": True}

    def test_panic_with_battery_applies_battery_too(self):
        """Payload wearable membawa battery (DP Tuya) -> ikut ter-update saat flag panic."""
        sb = _FakeSb()
        payload = {
            "event": "panic_button_pressed",
            "device_id": "HC-GLG-8821",
            "jamaah_id": "jam-1",
            "location": {"lat": -6.2, "lng": 106.8},
            "battery": 64,
        }
        with patch("event_handler.get_supabase_client", return_value=sb):
            event_handler.handle_panic(payload)

        updates = sb.updates("iot_devices")
        assert updates
        assert updates[0][2]["is_panic"] is True
        assert updates[0][2]["battery_level"] == 64
        assert "last_seen_at" in updates[0][2]

    def test_panic_with_invalid_battery_ignores_battery(self):
        """Battery di luar 0-100 / non-numerik diabaikan — tidak merusak flag panic."""
        sb = _FakeSb()
        payload = {
            "event": "panic_button_pressed",
            "device_id": "HC-GLG-8821",
            "jamaah_id": "jam-1",
            "location": {"lat": -6.2, "lng": 106.8},
            "battery": "low",
        }
        with patch("event_handler.get_supabase_client", return_value=sb):
            event_handler.handle_panic(payload)

        updates = sb.updates("iot_devices")
        assert updates and updates[0][2] == {"is_panic": True}

    def test_mobile_panic_battery_is_ignored(self):
        """SOS aplikasi tidak pernah menyentuh iot_devices — termasuk baterainya."""
        sb = _FakeSb()
        payload = {
            "event": "panic_alert",
            "source": "mobile",
            "incident_id": "inc-from-gateway",
            "device_id": "HC-GLG-8821",
            "jamaah_id": "jam-1",
            "location": {},
            "battery": 90,
        }
        with patch("event_handler.get_supabase_client", return_value=sb):
            event_handler.handle_panic(payload)

        assert sb.updates("iot_devices") == []
