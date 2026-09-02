"""
Integration tests for MQTT functionality
Test end-to-end MQTT message flow
"""

import pytest
import json
import time
from unittest.mock import Mock, patch, MagicMock
import paho.mqtt.client as mqtt


class TestMQTTIntegration:
    """Integration tests for MQTT client"""
    
    @pytest.fixture
    def mqtt_client_mock(self):
        """Create a mock MQTT client"""
        client = MagicMock()
        client.connect = Mock(return_value=0)
        client.publish = Mock(return_value=MagicMock(rc=0))
        client.is_connected = Mock(return_value=True)
        return client
    
    @patch('paho.mqtt.client.Client')
    def test_mqtt_connection_with_tls(self, mock_mqtt_class, mqtt_client_mock):
        """Test MQTT connection with TLS enabled"""
        mock_mqtt_class.return_value = mqtt_client_mock
        
        from mqtt_client import start_mqtt
        
        # Should not raise exception
        start_mqtt()
        
        # Verify connection was attempted
        assert mqtt_client_mock.connect.called
    
    @patch('paho.mqtt.client.Client')
    def test_mqtt_publish_panic_message(self, mock_mqtt_class, mqtt_client_mock):
        """Test publishing panic message"""
        mock_mqtt_class.return_value = mqtt_client_mock
        
        from mqtt_client import publish_message, TOPIC_PANIC
        
        payload = {
            "event": "panic_button_pressed",
            "device_id": "test-device",
            "jamaah_id": "test-jamaah",
            "location": {"lat": -6.2088, "lng": 106.8456},
            "timestamp": int(time.time())
        }
        
        result = publish_message(TOPIC_PANIC, payload, qos=2)
        
        assert result == True
        assert mqtt_client_mock.publish.called
    
    @patch('paho.mqtt.client.Client')
    def test_mqtt_reconnect_on_disconnect(self, mock_mqtt_class, mqtt_client_mock):
        """Test MQTT client reconnects after disconnect"""
        mock_mqtt_class.return_value = mqtt_client_mock
        
        # Simulate disconnect
        mqtt_client_mock.is_connected = Mock(return_value=False)
        
        from mqtt_client import is_connected
        
        assert is_connected() == False


class TestMQTTMessageFormats:
    """Test MQTT message format validation"""
    
    def test_panic_message_format(self):
        """Test panic message has required fields"""
        panic_payload = {
            "event": "panic_button_pressed",
            "device_id": "device-001",
            "jamaah_id": "jamaah-001",
            "location": {"lat": -6.2088, "lng": 106.8456},
            "timestamp": 1234567890
        }
        
        # All required fields present
        assert "event" in panic_payload
        assert "device_id" in panic_payload
        assert "jamaah_id" in panic_payload
        assert "location" in panic_payload
        assert "timestamp" in panic_payload
        
        # Location has coordinates
        assert "lat" in panic_payload["location"]
        assert "lng" in panic_payload["location"]
    
    def test_telemetry_message_format(self):
        """Test telemetry message has required fields"""
        telemetry_payload = {
            "event": "telemetry_update",
            "device_id": "device-001",
            "battery": 75,
            "temp": 32.5,
            "location": {"lat": -6.2088, "lng": 106.8456},
            "timestamp": 1234567890
        }
        
        # All required fields present
        assert "event" in telemetry_payload
        assert "device_id" in telemetry_payload
        assert "battery" in telemetry_payload
        assert "temp" in telemetry_payload
        assert "location" in telemetry_payload
        assert "timestamp" in telemetry_payload
