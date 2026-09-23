"""
Pytest fixtures/environment untuk test iot-bridge.

Menyetel env SEBELUM test module mengimpor `main` (config.Settings()
memvalidasi IOT_API_KEY saat import time), supaya suite bisa jalan tanpa
file .env dan TIDAK PERNAH menyentuh Supabase/MQTT produksi.
"""

import os

os.environ.setdefault("ENVIRONMENT", "development")
os.environ.setdefault(
    "IOT_API_KEY", "test-iot-api-key-for-unit-tests-minimum-32-chars-long"
)
os.environ.setdefault("MQTT_PASSWORD", "dummy-mqtt-password-for-tests")
os.environ.setdefault("MQTT_BROKER", "")  # "" = jangan coba connect di test

# Sentinel: database.py sengaja mengabaikan URL localhost ini, sehingga
# tidak ada klien Supabase nyata yang dibuat selama test.
os.environ["SUPABASE_URL"] = "http://localhost:8000"
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "dummy-service-role-key-for-tests")
