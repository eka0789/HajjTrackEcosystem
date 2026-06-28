import paho.mqtt.client as mqtt
import json
import logging
import uuid
from database import supabase_client
import logging

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("IoTBridgeMQTT")

MQTT_BROKER = "test.mosquitto.org"
MQTT_PORT = 1883
TOPIC_TELEMETRY = "hajjtrack/iot/telemetry"
TOPIC_PANIC = "hajjtrack/iot/panic"

# Callbacks
def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        logger.info(f"Berhasil terhubung ke MQTT Broker di {MQTT_BROKER}")
        client.subscribe([(TOPIC_TELEMETRY, 1), (TOPIC_PANIC, 2)])
        logger.info(f"Subscribed ke topik: {TOPIC_TELEMETRY}, {TOPIC_PANIC}")
    else:
        logger.error(f"Gagal terhubung, return code {rc}")

def on_message(client, userdata, msg):
    try:
        payload = json.loads(msg.payload.decode("utf-8"))
        logger.info(f"Menerima pesan dari {msg.topic}: {payload}")
        
        # Di environment aslinya, payload ini akan dikirim ke:
        # 1. Supabase (PostgreSQL) melalui REST API Supabase / Pydantic
        # 2. Redis PubSub untuk push via WebSocket ke Web Admin Command Center
        
        if msg.topic == TOPIC_TELEMETRY:
            logger.info(f"Mengupdate status baterai/lokasi untuk perangkat {payload.get('device_id')}")
            # Update iot_devices
            if payload.get('device_id'):
                try:
                    supabase_client.table('iot_devices').update({
                        'battery_level': payload.get('battery'),
                        'last_location_name': f"Lat: {payload.get('location', {}).get('lat')}, Lng: {payload.get('location', {}).get('lng')}"
                    }).eq('id', payload.get('device_id')).execute()
                except Exception as db_e:
                    logger.error(f"Gagal update telemetry ke Supabase: {db_e}")

        elif msg.topic == TOPIC_PANIC:
            logger.warning(f"🚨 PANIC BUTTON DITEKAN! Device: {payload.get('device_id')}")
            # Dapatkan informasi jamaah_id dan tenant_id dari tabel iot_devices
            try:
                device_res = supabase_client.table('iot_devices').select('*').eq('id', payload.get('device_id')).execute()
                if device_res.data and len(device_res.data) > 0:
                    device_info = device_res.data[0]
                    jamaah_id = device_info.get('jamaah_id')
                    tenant_id = device_info.get('tenant_id')
                    
                    if jamaah_id and tenant_id:
                        # Insert ke incidents
                        supabase_client.table('incidents').insert({
                            'id': str(uuid.uuid4()),
                            'jamaah_id': jamaah_id,
                            'tenant_id': tenant_id,
                            'jenis': 'panic',
                            'status': 'open',
                            'deskripsi': 'Panic button ditekan dari gelang.',
                            'lokasi_nama': 'Lokasi terakhir via IoT',
                            'lokasi_lat': payload.get('location', {}).get('lat'),
                            'lokasi_lng': payload.get('location', {}).get('lng')
                        }).execute()
                        
                        # Set is_panic = True di iot_devices (asumsi ada kolom is_panic, jika tidak ada, skip. Kita pakai update manual jika ada atau tambahkan di schema)
                        # supabase_client.table('iot_devices').update({'is_panic': True}).eq('id', payload.get('device_id')).execute()
                else:
                    logger.warning(f"Device ID {payload.get('device_id')} tidak ditemukan di database.")
            except Exception as db_e:
                logger.error(f"Gagal insert incident ke Supabase: {db_e}")
            
    except Exception as e:
        logger.error(f"Error parsing MQTT message: {e}")

# Client Initialization (paho-mqtt v2+)
mqtt_client = mqtt.Client(callback_api_version=mqtt.CallbackAPIVersion.VERSION2, client_id="HajjTrack_IoTBridge_01")
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message

def start_mqtt():
    try:
        logger.info("Mencoba menyambungkan MQTT Client...")
        mqtt_client.connect(MQTT_BROKER, MQTT_PORT, 60)
        mqtt_client.loop_start()  # Runs in background thread
    except Exception as e:
        logger.error(f"Koneksi MQTT Gagal: {e}")

def stop_mqtt():
    logger.info("Menghentikan MQTT Client...")
    mqtt_client.loop_stop()
    mqtt_client.disconnect()

def publish_message(topic: str, payload: dict):
    try:
        mqtt_client.publish(topic, json.dumps(payload))
        logger.info(f"Published ke {topic}: {payload}")
    except Exception as e:
        logger.error(f"Gagal publish: {e}")
