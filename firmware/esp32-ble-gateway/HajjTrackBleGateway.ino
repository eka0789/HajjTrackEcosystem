/*
 * HajjTrack BLE Gateway (ESP32) — jembatan gelang BLE -> MQTT broker VPS.
 *
 * Alur lengkap:
 *   Gelang BLE (tombol SOS) -> ESP32 (sketch ini) --mqtts--> 103.247.9.185:8883
 *   topic hajjtrack/iot/panic|telemetry -> iot-bridge -> Supabase
 *   (incidents + iot_devices) -> Realtime -> dashboard Live Monitoring.
 *
 * WAJIB DIPAHAMI SEBELUM FLASH:
 *  1. device_id yang dikirim HARUS sama persis (case-sensitive, huruf kecil,
 *     pemisah ':') dengan iot_devices.device_mac di DB — mis.
 *     "d8:fc:92:96:24:8f". Beda bentuk = bridge membuang pesan
 *     ("Device ... tidak terdaftar").
 *  2. UUID service/characteristic gelang berbeda per vendor. Jalankan sketch
 *     dengan MODE_SCAN=1 sekali, catat UUID service + characteristic tombol
 *     (yang punya property Notify/Read), isi ke konstanta di bawah, lalu
 *     kembalikan MODE_SCAN=0.
 *  3. Library (Arduino IDE, board "ESP32 Arduino"): WiFi (bawaan), BLE
 *     (bawaan), PubSubClient (mqtt:pubsub-client), ArduinoJson (bblanchon).
 *  4. TLS: trust anchor = ca.crt broker (infra/mosquitto/certs/ca.crt di VPS).
 *     Simpan isinya di tab baru bernama ca_cert.ino:
 *         const char MQTT_CA_CRT[] = R"EOF(
 *         -----BEGIN CERTIFICATE-----
 *         ...isi ca.crt...
 *         -----END CERTIFICATE-----
 *         )EOF";
 *  5. Kredensial MQTT user `ble_gateway` dibuat SEKALI di VPS:
 *         docker compose -f docker-compose.iot.yml exec mqtt-broker \
 *           mosquitto_passwd -b /mosquitto/config/passwd ble_gateway <PASSWORD-KUAT>
 *         docker compose -f docker-compose.iot.yml restart mqtt-broker
 *     (ACL infra/mosquitto/config/acl.conf: ble_gateway hanya boleh WRITE ke
 *     hajjtrack/iot/panic|telemetry|heartbeat — tidak bisa membaca data jamaah.)
 */

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <BLEDevice.h>
#include <BLEUtils.h>
#include <BLEScan.h>
#include <ArduinoJson.h>

// ===================== KONFIG — ISI DISINI =====================
const char *WIFI_SSID = "NAMA_WIFI";
const char *WIFI_PASS = "PASSWORD_WIFI";

const char *MQTT_HOST = "103.247.9.185";
const int   MQTT_PORT = 8883;              // MQTT over TLS
const char *MQTT_USER = "ble_gateway";
const char *MQTT_PASS = "PASSWORD_GATEWAY";

// MAC BLE target = alamat radio gelang (uppercase; BLE API selalu uppercase),
// DEVICE_ID = nilai yang dikirim ke broker (lowercase; harus == device_mac DB).
const char *BRACELET_MAC = "D8:FC:92:96:24:8F";   // gelang Jamaah 2
const char *DEVICE_ID    = "d8:fc:92:96:24:8f";

// UUID gelang — temukan via MODE_SCAN=1 (contoh: Nordic UART Service):
#define MODE_SCAN 0                        // 1 = dump layanan gelang lalu restart
static BLEUUID SERVICE_UUID("0000fff0-0000-1000-8000-00805f9b34fb"); // TODO
static BLEUUID CHAR_BUTTON ("0000fff1-0000-1000-8000-00805f9b34fb"); // TODO: tombol/SOS
static BLEUUID CHAR_TELLEM ("0000fff2-0000-1000-8000-00805f9b34fb"); // TODO: vitals/ Baterai (opsional)

// Lokasi: tanpa modul GPS, pakai koordinat statis maktab (opsional, bridge
// akan fallback ke iot_devices.last_lat/last_lng bila 0,0 tidak dipakai).
static const float SITE_LAT = 21.422487f;
static const float SITE_LNG = 39.826206f;

const unsigned long TELEMETRY_INTERVAL_MS = 60000;  // periode kirim telemetry
const unsigned long SOS_DEBOUNCE_MS       = 15000;  // anti dobel saat tombol lama
// =================================================================

extern const char MQTT_CA_CRT[];   // tab ca_cert.ino

WiFiClientSecure net;
PubSubClient mqtt(net);

static BLEAddress g_pendingAddr(BLEAddress((uint8_t[6]){0,0,0,0,0,0}));
static bool  g_havePending      = false;   // scan menemukan gelang, await connect
static bool  g_gadgetConnected  = false;
static BLEClientCharacteristic *g_buttonChar = nullptr;
static unsigned long g_lastSosSent = 0;
static unsigned long g_lastMqttRetry = 0;

// ---------------- Publisher HajjTrack ----------------
static void publishJson(const char *topic, JsonVariantConst root) {
  static char buf[512];
  serializeJson(root, buf);
  if (!mqtt.publish(topic, buf, /*retained=*/false)) {
    Serial.print(F("PUBLISH GAGAL rc="));
    Serial.println(mqtt.state());
  } else {
    Serial.print(F("published "));
    Serial.print(topic);
    Serial.print(F(": "));
    Serial.println(buf);
  }
}

static void sendSos() {
  unsigned long now = millis();
  if (now - g_lastSosSent < SOS_DEBOUNCE_MS) return;  // debounce tombol
  g_lastSosSent = now;

  StaticJsonDocument<256> doc;
  doc["event"]     = "panic_button_pressed";
  doc["source"]    = "wearable";
  doc["device_id"] = DEVICE_ID;
  JsonObject loc   = doc["location"].to<JsonObject>();
  loc["lat"] = SITE_LAT;
  loc["lng"] = SITE_LNG;
  publishJson("hajjtrack/iot/panic", doc);
}

static void sendTelemetry() {
  StaticJsonDocument<256> doc;
  doc["event"]         = "telemetry_update";
  doc["device_id"]     = DEVICE_ID;
  doc["battery_level"] = 77;        // TODO: baca characteristic baterai gelang
  doc["temperature"]   = 33.5;      // TODO: dari gelang
  JsonObject loc       = doc["location"].to<JsonObject>();
  loc["lat"] = SITE_LAT;
  loc["lng"] = SITE_LNG;
  publishJson("hajjtrack/iot/telemetry", doc);
}

// ---------------- BLE client ----------------
class ButtonCallbacks : public BLECharacteristicCallbacks {
  void onNotify(BLECharacteristic *c) override {
    std::string v = c->getValue();
    if (v.empty()) return;
    Serial.println(F("BLE notify dari gelang ->"));
    sendSos();
  }
  void onRead(BLECharacteristic *c) override {}
};
static ButtonCallbacks g_buttonCbs;

static void connectGadget(BLEAddress addr) {
  g_gadgetConnected = false;
  BLEClient *client = BLEDevice::createClient();
  if (!client->connect(addr)) {
    Serial.println(F("connect gelang gagal"));
    return;
  }
  BLERemoteService *svc = client->getService(SERVICE_UUID);
  if (!svc) {
    Serial.println(F("Service UUID tidak cocok — jalankan MODE_SCAN=1"));
    client->disconnect();
    return;
  }
  BLEClientCharacteristic *ch = svc->getCharacteristic(CHAR_BUTTON);
  if (!ch) {
    Serial.println(F("Characteristic tombol tidak ada — jalankan MODE_SCAN=1"));
    client->disconnect();
    return;
  }
  g_buttonChar = ch;
  if (ch->canNotify()) {
    ch->registerForNotify(&g_buttonCbs);
    Serial.println(F("SOS via notify aktif"));
  } else {
    Serial.println(F("Tanpa notify — fallback poll tiap loop"));
  }
  g_gadgetConnected = true;
}

class GadgetScanCb : public BLEAdvertisedDeviceCallbacks {
  void onResult(BLEAdvertisedDevice dev) override {
    if (strcmp(dev.getAddress().toString().c_str(), BRACELET_MAC) == 0) {
      g_pendingAddr = dev.getAddress();
      g_havePending = true;
      BLEDevice::getScan()->stop();
      Serial.println(F("Gelang ditemukan"));
    }
  }
};
static GadgetScanCb g_scanCbs;

static void startScan(uint32_t seconds) {
  BLEScan *scan = BLEDevice::getScan();
  scan->setAdvertisedDeviceCallbacks(&g_scanCbs);
  scan->setActiveScan(true, 200);
  scan->start(seconds, false);
}

// ---------------- WiFi + MQTT ----------------
static void ensureLink() {
  unsigned long now = millis();
  if (WiFi.status() != WL_CONNECTED && now - g_lastMqttRetry > 5000) {
    g_lastMqttRetry = now;
    Serial.println(F("WiFi (re)connect..."));
    WiFi.disconnect();
    WiFi.begin(WIFI_SSID, WIFI_PASS);
  }
  if (WiFi.status() != WL_CONNECTED) return;

  if (!mqtt.connected() && now - g_lastMqttRetry > 5000) {
    g_lastMqttRetry = now;
    net.setCACert(MQTT_CA_CRT);        // trust anchor ca.crt; SAN harus memuat IP broker
    mqtt.setServer(MQTT_HOST, MQTT_PORT);
    mqtt.setBufferSize(1024);
    Serial.print(F("MQTT connect... "));
    if (mqtt.connect("hajjtrack-gw", MQTT_USER, MQTT_PASS)) {
      Serial.println(F("OK"));
    } else {
      Serial.printf("rc=%d (cek user/passwd, ca.crt, port 8883 open)\n", mqtt.state());
    }
  }
  mqtt.loop();
}

// ---------------- MODE_SCAN: dump layanan gelang ----------------
static void scanOnce() {
  Serial.println(F("=== MODE_SCAN: catat UUID service/char gelang ==="));
  BLEDevice::init("hajjtrack-scanner");
  BLEScan *scan = BLEDevice::getScan();
  scan->setActiveScan(true, 400);
  BLEScanResults *res = scan->start(30);
  for (int i = 0; i < (int)res->getCount(); i++) {
    BLEAdvertisedDevice d = res->getDevice(i);
    std::string mac = d.getAddress().toString();
    if (mac.find("24:8F") != std::string::npos || mac.find("22:45") != std::string::npos) {
      Serial.printf("\n%s %s\n", mac.c_str(), d.getName().c_str());
      d.dumpServices();                 // service + char UUID per iklan
    }
  }
  Serial.println(F("\nSalin UUID service/char ke sketch, set MODE_SCAN=0."));
  delay(10000);
  ESP.restart();
}

void setup() {
  Serial.begin(115200);
  delay(1000);
#if MODE_SCAN
  scanOnce();
#endif
  BLEDevice::init("hajjtrack-gateway");
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  startScan(10);
}

void loop() {
  static unsigned long lastTelem = 0;
  static unsigned long lastScan  = 0;

  ensureLink();

  // connect di luar konteks callback scan (hindari deadlock stack BLE)
  if (!g_gadgetConnected && g_havePending) {
    g_havePending = false;
    connectGadget(g_pendingAddr);
  }
  // gelang hilang / belum ketemu -> scan ulang tiap 30 dtk
  if (!g_gadgetConnected && millis() - lastScan > 30000) {
    lastScan = millis();
    startScan(10);
  }

  // fallback poll utk gelang tanpa notify
  static unsigned long lastPoll = 0;
  if (g_gadgetConnected && g_buttonChar && !g_buttonChar->canNotify() &&
      millis() - lastPoll > 2000) {
    lastPoll = millis();
    std::string v = g_buttonChar->readValue();
    static uint8_t last = 0;
    if (!v.empty()) {
      uint8_t now = (uint8_t)(uint8_t)v[0];
      if (now != 0 && now != last) sendSos();
      last = now;
    }
  }

  if (g_gadgetConnected && mqtt.connected() &&
      millis() - lastTelem > TELEMETRY_INTERVAL_MS) {
    lastTelem = millis();
    sendTelemetry();
  }

  delay(100);
}
