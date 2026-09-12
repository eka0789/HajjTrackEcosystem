"""
MQTT Client with TLS/SSL Support and Proper Error Handling
Production-ready MQTT client for IoT Bridge
"""

import os
import json
import ssl
import logging
from typing import Optional
import paho.mqtt.client as mqtt

from config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

# MQTT Topics
TOPIC_PANIC = "hajjtrack/iot/panic"
TOPIC_TELEMETRY = "hajjtrack/iot/telemetry"
TOPIC_HEARTBEAT = "hajjtrack/iot/heartbeat"

# Global MQTT client
mqtt_client: Optional[mqtt.Client] = None


def on_connect(client, userdata, flags, rc):
    """Callback when connected to MQTT broker"""
    if rc == 0:
        logger.info(f"Connected to MQTT broker at {settings.MQTT_BROKER}:{settings.MQTT_PORT}")
        # Subscribe DI on_connect agar langganan otomatis dipulihkan setiap
        # kali paho reconnect ke broker.
        try:
            client.subscribe(TOPIC_PANIC, qos=1)
            client.subscribe(TOPIC_TELEMETRY, qos=1)
            logger.info("Subscribed ke %s dan %s", TOPIC_PANIC, TOPIC_TELEMETRY)
        except Exception:
            logger.exception("Gagal subscribe topik MQTT")
    else:
        error_codes = {
            1: "Connection refused - incorrect protocol version",
            2: "Connection refused - invalid client identifier",
            3: "Connection refused - server unavailable",
            4: "Connection refused - bad username or password",
            5: "Connection refused - not authorized"
        }
        logger.error(f"Failed to connect to MQTT broker: {error_codes.get(rc, f'Unknown error code {rc}')}")


def on_message(client, userdata, msg):
    """Callback saat pesan MQTT diterima — tulis ke Supabase via event_handler."""
    try:
        # Import lazy untuk menghindari import melingkar
        # (event_handler -> mqtt_client untuk konstanta topik)
        from event_handler import dispatch_message
        dispatch_message(msg.topic, msg.payload)
    except Exception:
        logger.exception("Gagal menangani pesan MQTT dari topik %s", msg.topic)


def on_disconnect(client, userdata, rc):
    """Callback when disconnected from MQTT broker"""
    if rc != 0:
        logger.warning(f"Unexpected MQTT disconnection. Code: {rc}. Attempting to reconnect...")


def on_publish(client, userdata, mid):
    """Callback when message is published"""
    logger.debug(f"Message {mid} published successfully")


def start_mqtt():
    """Initialize and start MQTT client with TLS"""
    global mqtt_client
    
    try:
        # Create MQTT client
        mqtt_client = mqtt.Client(
            client_id=f"iot_bridge_{os.getpid()}",
            clean_session=True
        )
        
        # Set callbacks
        mqtt_client.on_connect = on_connect
        mqtt_client.on_disconnect = on_disconnect
        mqtt_client.on_publish = on_publish
        mqtt_client.on_message = on_message
        
        # Set username and password
        if settings.MQTT_USERNAME and settings.MQTT_PASSWORD:
            mqtt_client.username_pw_set(
                username=settings.MQTT_USERNAME,
                password=settings.MQTT_PASSWORD
            )
            logger.info("MQTT authentication configured")
        
        # Configure TLS if enabled
        if settings.MQTT_USE_TLS:
            if os.path.exists(settings.MQTT_CA_CERT_PATH):
                mqtt_client.tls_set(
                    ca_certs=settings.MQTT_CA_CERT_PATH,
                    certfile=None,
                    keyfile=None,
                    cert_reqs=ssl.CERT_REQUIRED,
                    tls_version=ssl.PROTOCOL_TLS,
                    ciphers=None
                )
                mqtt_client.tls_insecure_set(False)
                logger.info(f"MQTT TLS enabled with CA cert: {settings.MQTT_CA_CERT_PATH}")
            else:
                logger.warning(f"CA certificate not found at {settings.MQTT_CA_CERT_PATH}. TLS disabled.")
                settings.MQTT_USE_TLS = False
        
        # Connect to broker
        mqtt_client.connect(
            host=settings.MQTT_BROKER,
            port=settings.MQTT_PORT,
            keepalive=60
        )
        
        # Start network loop in background thread
        mqtt_client.loop_start()
        
        logger.info("MQTT client started successfully")
        
    except Exception as e:
        logger.error(f"Failed to start MQTT client: {e}", exc_info=True)
        raise


def stop_mqtt():
    """Stop MQTT client gracefully"""
    global mqtt_client
    
    if mqtt_client:
        try:
            mqtt_client.loop_stop()
            mqtt_client.disconnect()
            logger.info("MQTT client stopped successfully")
        except Exception as e:
            logger.error(f"Error stopping MQTT client: {e}", exc_info=True)


def publish_message(topic: str, payload: dict, qos: int = 1) -> bool:
    """
    Publish message to MQTT topic
    
    Args:
        topic: MQTT topic
        payload: Message payload (will be JSON encoded)
        qos: Quality of Service (0, 1, or 2)
    
    Returns:
        bool: True if published successfully
    """
    global mqtt_client
    
    if not mqtt_client or not mqtt_client.is_connected():
        logger.error("MQTT client is not connected")
        return False
    
    try:
        # Convert payload to JSON
        message = json.dumps(payload)
        
        # Publish message
        result = mqtt_client.publish(
            topic=topic,
            payload=message,
            qos=qos,
            retain=False
        )
        
        if result.rc == mqtt.MQTT_ERR_SUCCESS:
            logger.info(f"Message published to {topic}: {message[:100]}...")
            return True
        else:
            logger.error(f"Failed to publish message. Error code: {result.rc}")
            return False
            
    except Exception as e:
        logger.error(f"Error publishing message: {e}", exc_info=True)
        return False


def is_connected() -> bool:
    """Check if MQTT client is connected"""
    global mqtt_client
    return mqtt_client is not None and mqtt_client.is_connected()
