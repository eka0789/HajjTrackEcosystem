"""
Unit tests for IoT Bridge - Panic and Telemetry
"""

import pytest
from fastapi.testclient import TestClient
from unittest.mock import Mock, patch
from main import app

client = TestClient(app)

# Valid API key for testing (should match .env.example)
VALID_API_KEY = "test-iot-api-key-for-unit-tests-minimum-32-chars-long"


class TestPanicAlert:
    """Test suite for panic alert endpoint"""
    
    @patch('mqtt_client.publish_message')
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
    
    @patch('mqtt_client.publish_message')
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
    
    @patch('mqtt_client.publish_message')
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
    
    @patch('mqtt_client.is_connected')
    def test_health_check_healthy(self, mock_is_connected):
        """Test health check when all systems are healthy"""
        mock_is_connected.return_value = True
        
        response = client.get("/health")
        
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"
        assert response.json()["checks"]["mqtt"] == "connected"
    
    @patch('mqtt_client.is_connected')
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
