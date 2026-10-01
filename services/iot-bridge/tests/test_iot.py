"""
Unit tests for IoT Bridge - Panic and Telemetry
"""

import pytest
from fastapi.testclient import TestClient
from types import SimpleNamespace
from unittest.mock import Mock, patch
from main import app

client = TestClient(app)

# Valid API key for testing (should match .env.example)
VALID_API_KEY = "test-iot-api-key-for-unit-tests-minimum-32-chars-long"


class TestPanicAlert:
    """Test suite for panic alert endpoint"""
    
    @patch('main.publish_message')
    def test_panic_alert_success(self, mock_publish):
        """Test successful panic alert"""
        mock_publish.return_value = True
        
        response = client.post(
            "/api/v1/iot/panic",
            headers={"X-API-Key": VALID_API_KEY},
            json={
                "device_id": "device-001",
                "jamaah_id": "jamaah-001",
                "latitude": -6.2088,
                "longitude": 106.8456
            }
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "success"
        assert mock_publish.called
    
    def test_panic_alert_invalid_api_key(self):
        """Test panic alert with invalid API key"""
        response = client.post(
            "/api/v1/iot/panic",
            headers={"X-API-Key": "invalid-key"},
            json={
                "device_id": "device-001",
                "jamaah_id": "jamaah-001",
                "latitude": -6.2088,
                "longitude": 106.8456
            }
        )
        
        assert response.status_code == 401
    
    def test_panic_alert_missing_api_key(self):
        """Test panic alert without API key"""
        response = client.post(
            "/api/v1/iot/panic",
            json={
                "device_id": "device-001",
                "jamaah_id": "jamaah-001",
                "latitude": -6.2088,
                "longitude": 106.8456
            }
        )
        
        assert response.status_code == 422
    
    def test_panic_alert_invalid_coordinates(self):
        """Test panic alert with invalid coordinates"""
        response = client.post(
            "/api/v1/iot/panic",
            headers={"X-API-Key": VALID_API_KEY},
            json={
                "device_id": "device-001",
                "jamaah_id": "jamaah-001",
                "latitude": 91.0,  # Invalid
                "longitude": 181.0  # Invalid
            }
        )
        
        assert response.status_code == 422
    
    @patch('main.publish_message')
    def test_panic_alert_mqtt_failure(self, mock_publish):
        """Test panic alert when MQTT publish fails"""
        mock_publish.return_value = False
        
        response = client.post(
            "/api/v1/iot/panic",
            headers={"X-API-Key": VALID_API_KEY},
            json={
                "device_id": "device-001",
                "jamaah_id": "jamaah-001",
                "latitude": -6.2088,
                "longitude": 106.8456
            }
        )
        
        assert response.status_code == 503


class TestTelemetry:
    """Test suite for telemetry endpoint"""
    
    @patch('main.publish_message')
    def test_telemetry_success(self, mock_publish):
        """Test successful telemetry data submission"""
        mock_publish.return_value = True
        
        response = client.post(
            "/api/v1/iot/telemetry",
            headers={"X-API-Key": VALID_API_KEY},
            json={
                "device_id": "device-001",
                "battery_level": 75,
                "temperature": 32.5,
                "latitude": -6.2088,
                "longitude": 106.8456
            }
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "success"
    
    def test_telemetry_invalid_battery_level(self):
        """Test telemetry with invalid battery level"""
        response = client.post(
            "/api/v1/iot/telemetry",
            headers={"X-API-Key": VALID_API_KEY},
            json={
                "device_id": "device-001",
                "battery_level": 150,  # Invalid (> 100)
                "temperature": 32.5,
                "latitude": -6.2088,
                "longitude": 106.8456
            }
        )
        
        assert response.status_code == 422
    
    def test_telemetry_invalid_temperature(self):
        """Test telemetry with invalid temperature"""
        response = client.post(
            "/api/v1/iot/telemetry",
            headers={"X-API-Key": VALID_API_KEY},
            json={
                "device_id": "device-001",
                "battery_level": 75,
                "temperature": 150.0,  # Invalid (> 100)
                "latitude": -6.2088,
                "longitude": 106.8456
            }
        )
        
        assert response.status_code == 422


class TestHealthCheck:
    """Test suite for health check"""
    
    @patch('main.is_connected')
    def test_health_check_healthy(self, mock_is_connected):
        """Test health check when all systems are healthy"""
        mock_is_connected.return_value = True
        
        response = client.get("/health")
        
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"
        assert response.json()["checks"]["mqtt"] == "connected"
    
    @patch('main.is_connected')
    def test_health_check_degraded(self, mock_is_connected):
        """Test health check when MQTT is disconnected"""
        mock_is_connected.return_value = False
        
        response = client.get("/health")
        
        assert response.status_code == 503
        assert response.json()["status"] == "degraded"
        assert response.json()["checks"]["mqtt"] == "disconnected"


@pytest.fixture(autouse=True)
def mock_settings():
    """Mock settings for all tests"""
    with patch('config.settings') as mock:
        mock.IOT_API_KEY = VALID_API_KEY
        mock.ENVIRONMENT = "testing"
        mock.DEBUG = True
        yield mock


# ---------------------------------------------------------------------------
# SOS gelang (wearable): insert SINKRON dulu, MQTT hanya pelengkap
# ---------------------------------------------------------------------------

class _FakeBridgeDb:
    """Fake supabase-py yang cukup untuk alur ingest SOS gelang."""

    def __init__(self):
        self.calls = []
        self.device_row = {"id": "dev-1", "jamaah_id": "jam-1", "tenant_id": "ten-1"}
        self.insert_row = {"id": "inc-test-0001"}

    def table(self, name):
        return _FakeBridgeQuery(self, name)


class _FakeBridgeQuery:
    def __init__(self, db, table):
        self._db = db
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
        self._db.calls.append((self._table, self._op, self._payload))
        if self._op == "select":
            row = self._db.device_row
            return SimpleNamespace(data=[row] if row else [])
        if self._op == "insert":
            row = self._db.insert_row
            return SimpleNamespace(data=[row] if row else [])
        return SimpleNamespace(data=[{}])


def _post_panic():
    return client.post(
        "/api/v1/iot/panic",
        headers={"X-API-Key": VALID_API_KEY},
        json={
            "device_id": "HC-GLG-8821",
            "jamaah_id": "jam-1",
            "latitude": -6.2088,
            "longitude": 106.8456,
        },
    )


@pytest.mark.unit
class TestPanicDurableWearable:
    """SOS gelang harus selamat walau MQTT mati — sama durabelnya dengan SOS app."""

    @patch("main.get_supabase_client")
    @patch("main.publish_message")
    def test_panic_persists_incident_even_when_mqtt_down(self, mock_publish, mock_db):
        mock_publish.return_value = False
        db = _FakeBridgeDb()
        mock_db.return_value = db

        response = _post_panic()

        assert response.status_code == 200
        body = response.json()
        assert body["persisted"] is True
        assert body["mqtt_delivered"] is False
        assert body["incident_id"] == "inc-test-0001"

        inserts = [c for c in db.calls if c[1] == "insert"]
        assert inserts[0][0] == "incidents"
        assert inserts[0][2]["source"] == "wearable"
        assert inserts[0][2]["deskripsi"] == "SOS dari gelang HajjCare-Link"

    @patch("main.get_supabase_client")
    @patch("main.publish_message")
    def test_panic_marks_bracelet_panic_flag(self, mock_publish, mock_db):
        mock_publish.return_value = True
        db = _FakeBridgeDb()
        mock_db.return_value = db

        response = _post_panic()

        assert response.status_code == 200
        device_updates = [
            c for c in db.calls if c[0] == "iot_devices" and c[1] == "update"
        ]
        assert device_updates, "gelang harus ditandai panic secara sinkron"
        assert device_updates[0][2] == {"is_panic": True}

    @patch("main.get_supabase_client")
    @patch("main.publish_message")
    def test_mqtt_payload_carries_incident_id_and_source(self, mock_publish, mock_db):
        mock_publish.return_value = True
        mock_db.return_value = _FakeBridgeDb()

        response = _post_panic()

        assert response.status_code == 200
        payload = mock_publish.call_args[0][1]
        assert payload["event"] == "panic_button_pressed"
        assert payload["source"] == "wearable"
        assert payload["incident_id"] == "inc-test-0001"

    @patch("main.get_supabase_client")
    @patch("main.publish_message")
    def test_503_when_neither_persisted_nor_published(self, mock_publish, mock_db):
        """Kedua jalur gagal = SOS tidak tercatat di mana pun -> 503."""
        mock_publish.return_value = False
        mock_db.return_value = None  # DB tidak tersedia

        response = _post_panic()

        assert response.status_code == 503

    @patch("main.get_supabase_client")
    @patch("main.publish_message")
    def test_panic_with_battery_updates_device_battery(self, mock_publish, mock_db):
        """SOS membawa battery_level (DP Tuya) -> baterai gelang ikut ter-update."""
        mock_publish.return_value = True
        db = _FakeBridgeDb()
        mock_db.return_value = db

        response = client.post(
            "/api/v1/iot/panic",
            headers={"X-API-Key": VALID_API_KEY},
            json={
                "device_id": "HC-GLG-8821",
                "jamaah_id": "jam-1",
                "latitude": -6.2088,
                "longitude": 106.8456,
                "battery_level": 73,
            },
        )

        assert response.status_code == 200
        device_updates = [c for c in db.calls if c[0] == "iot_devices" and c[1] == "update"]
        assert device_updates, "gelang harus di-update sinkron"
        payload = device_updates[0][2]
        assert payload["is_panic"] is True
        assert payload["battery_level"] == 73
        # baterai ikut -> last_seen_at ikut diperbarui (connection dashboard akurat)
        assert "last_seen_at" in payload

        mqtt_payload = mock_publish.call_args[0][1]
        assert mqtt_payload["battery"] == 73

    @patch("main.get_supabase_client")
    @patch("main.publish_message")
    def test_panic_without_battery_keeps_legacy_update(self, mock_publish, mock_db):
        """Kompatibilitas mundur: tanpa battery_level, update tetap is_panic saja."""
        mock_publish.return_value = True
        db = _FakeBridgeDb()
        mock_db.return_value = db

        response = _post_panic()

        assert response.status_code == 200
        device_updates = [c for c in db.calls if c[0] == "iot_devices" and c[1] == "update"]
        assert device_updates[0][2] == {"is_panic": True}
        mqtt_payload = mock_publish.call_args[0][1]
        assert mqtt_payload["battery"] is None

    @patch("main.get_supabase_client")
    def test_panic_invalid_battery_rejected(self, mock_db):
        """battery_level di luar 0-100 harus ditolak pydantic (422)."""
        mock_db.return_value = _FakeBridgeDb()

        response = client.post(
            "/api/v1/iot/panic",
            headers={"X-API-Key": VALID_API_KEY},
            json={
                "device_id": "HC-GLG-8821",
                "jamaah_id": "jam-1",
                "latitude": -6.2088,
                "longitude": 106.8456,
                "battery_level": 150,
            },
        )

        assert response.status_code == 422


# ---------------------------------------------------------------------------
# Baterai gelang Tuya (adapter cloud): update SINKRON tanpa koordinat
# ---------------------------------------------------------------------------

class _FakeBatteryDb(_FakeBridgeDb):
    """Fake DB: update iot_devices mengembalikan baris bila device dikenal."""

    def __init__(self, known=True):
        super().__init__()
        self.known = known

    def table(self, name):
        q = _FakeBatteryQuery(self, name)
        return q


class _FakeBatteryQuery(_FakeBridgeQuery):
    def execute(self):
        self._db.calls.append((self._table, self._op, self._payload))
        if self._op == "select":
            row = self._db.device_row
            return SimpleNamespace(data=[row] if row else [])
        if self._op == "insert":
            row = self._db.insert_row
            return SimpleNamespace(data=[row] if row else [])
        if self._op == "update":
            return SimpleNamespace(data=[{"device_mac": "x"}] if self._db.known else [])
        return SimpleNamespace(data=[{}])


@pytest.mark.unit
class TestBatteryEndpoint:
    """POST /api/v1/iot/battery — jalur baterai gelang Tuya (tanpa GPS)."""

    def _post(self, body):
        return client.post(
            "/api/v1/iot/battery",
            headers={"X-API-Key": VALID_API_KEY},
            json=body,
        )

    @patch("main.get_supabase_client")
    def test_battery_updates_iot_devices(self, mock_db):
        db = _FakeBatteryDb(known=True)
        mock_db.return_value = db

        response = self._post({"device_id": "d8:fc:92:96:24:8f", "battery_level": 88})

        assert response.status_code == 200
        assert response.json()["battery_level"] == 88
        updates = [c for c in db.calls if c[0] == "iot_devices" and c[1] == "update"]
        assert updates, "baterai harus di-update sinkron ke iot_devices"
        payload = updates[0][2]
        assert payload["battery_level"] == 88
        assert "last_seen_at" in payload
        # JANGAN sentuh koordinat — itu milik jalur telemetry mobile
        assert "last_lat" not in payload
        assert "last_lng" not in payload
        # JANGAN sentuh is_panic — hanya jalur SOS yang boleh
        assert "is_panic" not in payload

    @patch("main.get_supabase_client")
    def test_battery_unknown_device_404(self, mock_db):
        mock_db.return_value = _FakeBatteryDb(known=False)

        response = self._post({"device_id": "aa:bb:cc:dd:ee:ff", "battery_level": 50})

        assert response.status_code == 404

    @patch("main.get_supabase_client")
    def test_battery_no_db_503(self, mock_db):
        mock_db.return_value = None

        response = self._post({"device_id": "d8:fc:92:96:24:8f", "battery_level": 50})

        assert response.status_code == 503

    def test_battery_requires_api_key(self):
        response = client.post(
            "/api/v1/iot/battery",
            json={"device_id": "d8:fc:92:96:24:8f", "battery_level": 50},
        )

        assert response.status_code == 422

    @patch("main.get_supabase_client")
    def test_battery_invalid_level_rejected(self, mock_db):
        mock_db.return_value = _FakeBatteryDb()

        response = self._post({"device_id": "d8:fc:92:96:24:8f", "battery_level": 101})

        assert response.status_code == 422
