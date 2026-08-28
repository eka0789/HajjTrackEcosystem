import paho.mqtt.client as mqtt
import json
import logging
import uuid
import os
import ssl
import queue
import threading
import time
from datetime import datetime, timezone
from database import supabase_client, get_supabase_client

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("IoTBridgeMQTT")

MQTT_BROKER = os.getenv("MQTT_BROKER", "localhost")
MQTT_PORT = int(os.getenv("MQTT_PORT", "1883"))
MQTT_USE_TLS = os.getenv("MQTT_USE_TLS", "true").lower() in ("true", "1", "yes")
MQTT_USERNAME = os.getenv("MQTT_USERNAME", None)
MQTT_PASSWORD = os.getenv("MQTT_PASSWORD", None)
MQTT_CLIENT_ID = os.getenv("MQTT_CLIENT_ID", f"HajjTrack_IoTBridge_{uuid.uuid4().hex[:8]}")

TOPIC_TELEMETRY = "hajjtrack/iot/telemetry"
TOPIC_PANIC = "hajjtrack/iot/panic"

# Telemetry Batch Queue
telemetry_queue = queue.Queue(maxsize=10000)
batch_worker_running = True

def telemetry_batch_worker():
    """Worker background thread untuk melakukan batch insert/update data telemetry"""
    while batch_worker_running:
        batch = []
        try:
            # Ambil item dari queue hingga 50 item atau timeout 2 detik
            start_time = time.time()
            while len(batch) < 50 and (time.time() - start_time) < 2.0:
                try:
                    item = telemetry_queue.get(timeout=0.2)
                    batch.append(item)
                    telemetry_queue.task_done()
                except queue.Empty:
                    break

            if batch:
                db_client = get_supabase_client()
                if db_client:
                    for payload in batch:
                        device_id = payload.get("device_id")
                        if device_id:
                            try:
                                lat = payload.get("location", {}).get("lat")
                                lng = payload.get("location", {}).get("lng")
                                db_client.table('iot_devices').update({
                                    'battery_level': payload.get('battery'),
                                    'temperature_celsius': payload.get('temp'),
                                    'last_location_name': f"Lat: {lat}, Lng: {lng}" if lat and lng else None,
                                    'last_lat': lat,
                                    'last_lng': lng,
                                    'last_seen_at': datetime.now(timezone.utc).isoformat()
                                }).eq('device_mac', device_id).execute()
                            except Exception as db_e:
                                logger.error(f"Gagal update telemetry untuk {device_id}: {db_e}")
                else:
                    logger.warning("Supabase client belum terkonfigurasi, telemetry skipped.")
        except Exception as e:
            logger.error(f"Error pada telemetry batch worker: {e}")
        time.sleep(0.1)

# Callbacks
def on_connect(client, userdata, flags, rc, properties=None):
    if rc == 0:
        logger.info(f"Berhasil terhubung ke MQTT Broker ({MQTT_BROKER}:{MQTT_PORT})")
        client.subscribe([(TOPIC_TELEMETRY, 1), (TOPIC_PANIC, 2)])
        logger.info(f"Subscribed ke topik: {TOPIC_TELEMETRY}, {TOPIC_PANIC}")
    else:
        logger.error(f"Gagal terhubung ke MQTT Broker, return code {rc}")

def on_message(client, userdata, msg):
    try:
        payload = json.loads(msg.payload.decode("utf-8"))
        logger.info(f"Menerima pesan dari {msg.topic}: {payload}")
        
        if msg.topic == TOPIC_TELEMETRY:
            if not telemetry_queue.full():
                telemetry_queue.put(payload)
            else:
                logger.warning("Telemetry queue penuh! Data terbuang.")

        elif msg.topic == TOPIC_PANIC:
            logger.warning(f"🚨 PANIC BUTTON DITEKAN! Device: {payload.get('device_id')}")
            db_client = get_supabase_client()
            if not db_client:
                logger.error("Supabase client tidak tersedia untuk memproses panic alert.")
                return

            try:
                device_res = db_client.table('iot_devices').select('*').eq('device_mac', payload.get('device_id')).execute()
                if device_res.data and len(device_res.data) > 0:
                    device_info = device_res.data[0]
                    jamaah_id = device_info.get('jamaah_id')
                    tenant_id = device_info.get('tenant_id')
                    
                    if jamaah_id and tenant_id:
                        db_client.table('incidents').insert({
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
                        
                        db_client.table('iot_devices').update({'is_panic': True}).eq('device_mac', payload.get('device_id')).execute()
                else:
                    logger.warning(f"Device ID {payload.get('device_id')} tidak ditemukan di database.")
            except Exception as db_e:
                logger.error(f"Gagal insert incident ke Supabase: {db_e}")
            
    except Exception as e:
        logger.error(f"Error parsing MQTT message: {e}")

# Client Initialization
mqtt_client = mqtt.Client(callback_api_version=mqtt.CallbackAPIVersion.VERSION2, client_id=MQTT_CLIENT_ID)
mqtt_client.on_connect = on_connect
mqtt_client.on_message = on_message

if MQTT_USERNAME and MQTT_PASSWORD:
    mqtt_client.username_pw_set(MQTT_USERNAME, MQTT_PASSWORD)

if MQTT_USE_TLS or MQTT_PORT == 8883:
    mqtt_client.tls_set(cert_reqs=ssl.CERT_REQUIRED, tls_version=ssl.PROTOCOL_TLSv1_2)

worker_thread = threading.Thread(target=telemetry_batch_worker, daemon=True)

def start_mqtt():
    global batch_worker_running, worker_thread
    batch_worker_running = True
    if not worker_thread.is_alive():
        worker_thread = threading.Thread(target=telemetry_batch_worker, daemon=True)
        worker_thread.start()
    try:
        logger.info(f"Mencoba menyambungkan MQTT Client ke {MQTT_BROKER}:{MQTT_PORT}...")
        mqtt_client.connect(MQTT_BROKER, MQTT_PORT, 60)
        mqtt_client.loop_start()
    except Exception as e:
        logger.error(f"Koneksi MQTT Gagal: {e}")

def stop_mqtt():
    global batch_worker_running
    batch_worker_running = False
    logger.info("Menghentikan MQTT Client...")
    mqtt_client.loop_stop()
    mqtt_client.disconnect()

def publish_message(topic: str, payload: dict):
    result = mqtt_client.publish(topic, json.dumps(payload), qos=1)
    if result.rc != mqtt.MQTT_ERR_SUCCESS:
        raise RuntimeError(f"MQTT publish failed with code {result.rc}")
    logger.info("Published event to %s for device %s", topic, payload.get("device_id"))
