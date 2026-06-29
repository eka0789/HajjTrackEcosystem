import json
import paho.mqtt.client as mqtt
import time

MQTT_BROKER = "test.mosquitto.org"
MQTT_PORT = 1883
TOPIC_PANIC = "hajjtrack/iot/panic"

client = mqtt.Client(callback_api_version=mqtt.CallbackAPIVersion.VERSION2)
client.connect(MQTT_BROKER, MQTT_PORT, 60)

# Simulate panic button from device '33333333-3333-3333-3333-333333333332' (seed user)
payload = {
    "device_id": "33333333-3333-3333-3333-333333333332",
    "location": {"lat": 21.4225, "lng": 39.8262},
    "timestamp": int(time.time())
}

client.publish(TOPIC_PANIC, json.dumps(payload))
print("Test panic message published.")
client.disconnect()
