# Flutter App sebagai Virtual IoT Gateway (Solusi Sementara)

> **Status:** Interim Solution - Menunggu Hardware IoT Gateway Physical
> 
> **Use Case:** Pilot testing & MVP deployment sebelum procurement hardware BLE gateway

---

## 1. Konsep Solusi

Karena hardware BLE gateway (Advantech/Moxa) belum tersedia, aplikasi Flutter jamaah dapat berfungsi sebagai **Virtual Gateway** dengan memanfaatkan:

✅ **GPS Built-in** smartphone untuk location tracking
✅ **Internet connectivity** smartphone untuk publish ke MQTT/REST API
✅ **Background service** untuk continuous tracking
✅ **Battery optimization** untuk efisiensi daya

### Perbandingan dengan Hardware Gateway

| Aspek | Hardware Gateway | Flutter Virtual Gateway |
|---|---|---|
| **Coverage** | 200-300 wristband BLE per gateway | 1 device (self-tracking) |
| **Deployment** | Bus, tenda, hotel | Individual jamaah |
| **Cost** | $200-500 per unit | $0 (pakai phone jamaah) |
| **Battery** | Dedicated power/solar | Phone battery dependent |
| **Reliability** | Industrial grade | Consumer grade |
| **Internet** | 4G dedicated | Shared with phone |
| **Use Case** | Production scale | MVP/Pilot testing |

---

## 2. Arsitektur Teknis

```
┌─────────────────────────────────────────────────────────────┐
│                    FLUTTER APP (Jamaah)                      │
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ GPS Service  │  │ BLE Scanner  │  │ Panic Button │      │
│  │ (Geolocator) │  │ (Optional)   │  │ (Emergency)  │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                  │                  │              │
│         └──────────────────┴──────────────────┘              │
│                           ▼                                  │
│              ┌─────────────────────────┐                     │
│              │  Location Manager       │                     │
│              │  - Periodic tracking    │                     │
│              │  - Geofencing check     │                     │
│              │  - Battery optimization │                     │
│              └──────────┬──────────────┘                     │
│                         ▼                                    │
│              ┌─────────────────────────┐                     │
│              │  MQTT Client / HTTP     │                     │
│              │  - Publish telemetry    │                     │
│              │  - Panic alert          │                     │
│              └──────────┬──────────────┘                     │
└─────────────────────────┼────────────────────────────────────┘
                          │
                          ▼ HTTPS
┌─────────────────────────────────────────────────────────────┐
│                    IoT Bridge (FastAPI)                      │
│  POST /api/v1/iot/telemetry                                 │
│  POST /api/v1/iot/panic                                     │
│                          │                                   │
│                          ▼ MQTT                              │
│                  ┌───────────────┐                          │
│                  │ MQTT Broker   │                          │
│                  │ (HiveMQ Cloud)│                          │
│                  └───────┬───────┘                          │
└──────────────────────────┼──────────────────────────────────┘
                           ▼
              ┌─────────────────────────┐
              │   Backend Services      │
              │   - Real-time dashboard │
              │   - Alert system        │
              │   - Database (Supabase) │
              └─────────────────────────┘
```

---

## 3. Fitur yang Bisa Diimplementasikan

### ✅ **Fitur Core (Must Have)**

1. **Real-time Location Tracking**
   - GPS position setiap 30 detik (configurable)
   - Accuracy threshold: 20 meter
   - Battery-aware (adaptive interval)

2. **Panic Button Emergency**
   - One-tap SOS alert
   - Auto-send location + jamaah_id
   - Visual + haptic feedback

3. **Geofencing Alert**
   - Deteksi keluar zona aman
   - Radius: 500m dari koordinat kloter
   - Local notification + backend alert

4. **Telemetry Data**
   - Battery level monitoring
   - Network status (online/offline)
   - Last seen timestamp

### 🔄 **Fitur Optional (Nice to Have)**

5. **Offline Mode with Queue**
   - Store location data locally saat offline
   - Auto-sync saat internet tersedia
   - SQLite local storage

6. **BLE Scanning (Bonus)**
   - Scan nearby BLE wristbands (jika tersedia)
   - Proximity detection antar jamaah
   - Group cohesion monitoring

---

## 4. Trade-offs & Limitasi

### ⚠️ **Limitasi Solusi Ini:**

| Issue | Impact | Mitigation |
|---|---|---|
| **Phone battery drain** | Tracking jalan terus | Adaptive GPS interval, battery optimization |
| **Jamaah lupa bawa HP** | No tracking | Manual check-in di petugas, buddy system |
| **Internet cost** | Roaming mahal di Arab Saudi | Batch upload, compress data, partner dengan telco |
| **Tidak bisa track wristband** | Hanya self-tracking | Phase out saat hardware gateway ready |
| **Coverage gap** | Tidak bisa monitor jamaah tanpa HP | Target 80%+ jamaah punya smartphone |

### ✅ **Keuntungan:**

- **Zero hardware cost** - Ideal untuk MVP & pilot testing
- **Fast deployment** - Update via app store
- **Rich functionality** - Bisa pakai semua sensor phone
- **User control** - Jamaah bisa lihat tracking mereka sendiri
- **Scalable** - Backend infrastructure sama dengan hardware gateway

---

## 5. Implementasi Teknis

### A. Flutter Packages yang Dibutuhkan

```yaml
dependencies:
  # Location tracking
  geolocator: ^12.0.0
  location: ^7.0.0
  
  # Background service
  flutter_background_service: ^5.0.0
  workmanager: ^0.5.2
  
  # MQTT (optional)
  mqtt_client: ^10.0.0
  
  # HTTP client
  dio: ^5.4.0
  
  # Local storage (offline mode)
  sqflite: ^2.3.0
  hive_flutter: ^1.1.0
  
  # State management
  flutter_bloc: ^8.1.0
  
  # Geofencing
  geofence_service: ^5.0.0
```

### B. Struktur Kode (Simplified)

```dart
lib/
├── features/
│   └── tracking/
│       ├── data/
│       │   ├── repositories/
│       │   │   └── location_repository.dart
│       │   └── datasources/
│       │       ├── location_local_datasource.dart
│       │       └── iot_api_datasource.dart
│       ├── domain/
│       │   ├── entities/
│       │   │   └── telemetry.dart
│       │   └── usecases/
│       │       ├── start_tracking.dart
│       │       └── send_panic_alert.dart
│       └── presentation/
│           ├── bloc/
│           │   └── tracking_bloc.dart
│           └── widgets/
│               └── panic_button.dart
└── core/
    └── services/
        ├── background_location_service.dart
        ├── mqtt_service.dart (optional)
        └── geofencing_service.dart
```

### C. Background Service Implementation

**File:** `lib/core/services/background_location_service.dart`

```dart
import 'package:flutter_background_service/flutter_background_service.dart';
import 'package:geolocator/geolocator.dart';
import 'package:dio/dio.dart';

class BackgroundLocationService {
  static const String IOT_BRIDGE_URL = "https://iot-bridge.hajjtrack.com";
  static const String API_KEY = "your_api_key_here"; // Dari env
  
  static Future<void> initialize() async {
    final service = FlutterBackgroundService();
    
    await service.configure(
      androidConfiguration: AndroidConfiguration(
        onStart: onStart,
        autoStart: true,
        isForegroundMode: true,
        notificationChannelId: 'hajjtrack_tracking',
        initialNotificationTitle: 'HajjTrack Tracking',
        initialNotificationContent: 'Tracking lokasi aktif',
        foregroundServiceNotificationId: 888,
      ),
      iosConfiguration: IosConfiguration(
        autoStart: true,
        onForeground: onStart,
        onBackground: onIosBackground,
      ),
    );
    
    service.startService();
  }
  
  @pragma('vm:entry-point')
  static void onStart(ServiceInstance service) async {
    // Loop tracking setiap 30 detik
    Timer.periodic(const Duration(seconds: 30), (timer) async {
      try {
        // Get current position
        Position position = await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.high,
        );
        
        // Get battery level
        final batteryLevel = await Battery().batteryLevel;
        
        // Prepare telemetry payload
        final payload = {
          "device_id": "PHONE_${DeviceInfo.deviceId}", // Unique phone ID
          "battery_level": batteryLevel,
          "temperature": 0.0, // Phone tidak punya sensor temp ambient
          "latitude": position.latitude,
          "longitude": position.longitude,
        };
        
        // Send to IoT Bridge
        await _sendTelemetry(payload);
        
        // Update notification
        service.invoke('update', {
          'lat': position.latitude,
          'lng': position.longitude,
          'time': DateTime.now().toIso8601String(),
        });
        
      } catch (e) {
        print('Error in background tracking: $e');
      }
    });
  }
  
  static Future<void> _sendTelemetry(Map<String, dynamic> payload) async {
    try {
      final dio = Dio();
      
      await dio.post(
        '$IOT_BRIDGE_URL/api/v1/iot/telemetry',
        data: payload,
        options: Options(
          headers: {
            'X-API-Key': API_KEY,
            'Content-Type': 'application/json',
          },
        ),
      );
      
      print('Telemetry sent successfully');
      
    } catch (e) {
      print('Failed to send telemetry: $e');
      // TODO: Store locally for retry
    }
  }
  
  @pragma('vm:entry-point')
  static Future<bool> onIosBackground(ServiceInstance service) async {
    // iOS background handling
    return true;
  }
}
```

### D. Panic Button Implementation

**File:** `lib/features/tracking/presentation/widgets/panic_button.dart`

```dart
import 'package:flutter/material.dart';
import 'package:flutter_bloc/flutter_bloc.dart';
import '../bloc/tracking_bloc.dart';

class PanicButton extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return BlocBuilder<TrackingBloc, TrackingState>(
      builder: (context, state) {
        return GestureDetector(
          onLongPress: () => _showPanicConfirmation(context),
          child: Container(
            width: 120,
            height: 120,
            decoration: BoxDecoration(
              color: Colors.red,
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(
                  color: Colors.red.withOpacity(0.5),
                  spreadRadius: 5,
                  blurRadius: 20,
                ),
              ],
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  Icons.warning_amber_rounded,
                  size: 50,
                  color: Colors.white,
                ),
                SizedBox(height: 8),
                Text(
                  'SOS',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  'Tahan 2 detik',
                  style: TextStyle(
                    color: Colors.white70,
                    fontSize: 10,
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
  
  void _showPanicConfirmation(BuildContext context) {
    showDialog(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: Text('⚠️ Darurat!'),
        content: Text(
          'Apakah Anda benar-benar membutuhkan bantuan darurat? '
          'Tim petugas akan segera dihubungi.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: Text('Batal'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            onPressed: () {
              Navigator.pop(ctx);
              context.read<TrackingBloc>().add(SendPanicAlert());
              _showPanicSent(context);
            },
            child: Text('Ya, Kirim SOS'),
          ),
        ],
      ),
    );
  }
  
  void _showPanicSent(BuildContext context) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            Icon(Icons.check_circle, color: Colors.white),
            SizedBox(width: 12),
            Expanded(
              child: Text('Sinyal darurat terkirim! Petugas akan segera datang.'),
            ),
          ],
        ),
        backgroundColor: Colors.green,
        duration: Duration(seconds: 5),
      ),
    );
  }
}
```

### E. API Integration

**File:** `lib/features/tracking/data/datasources/iot_api_datasource.dart`

```dart
import 'package:dio/dio.dart';

class IotApiDataSource {
  final Dio _dio;
  final String baseUrl;
  final String apiKey;
  
  IotApiDataSource({
    required this.baseUrl,
    required this.apiKey,
  }) : _dio = Dio() {
    _dio.options.headers['X-API-Key'] = apiKey;
    _dio.options.headers['Content-Type'] = 'application/json';
    _dio.options.connectTimeout = Duration(seconds: 10);
  }
  
  Future<void> sendTelemetry({
    required String deviceId,
    required int batteryLevel,
    required double latitude,
    required double longitude,
  }) async {
    try {
      final response = await _dio.post(
        '$baseUrl/api/v1/iot/telemetry',
        data: {
          'device_id': deviceId,
          'battery_level': batteryLevel,
          'temperature': 0.0, // Not available on phone
          'latitude': latitude,
          'longitude': longitude,
        },
      );
      
      if (response.statusCode != 200) {
        throw Exception('Failed to send telemetry: ${response.statusCode}');
      }
      
    } on DioException catch (e) {
      if (e.type == DioExceptionType.connectionTimeout) {
        throw Exception('Connection timeout');
      }
      throw Exception('Network error: ${e.message}');
    }
  }
  
  Future<void> sendPanicAlert({
    required String deviceId,
    required String jamaahId,
    required double latitude,
    required double longitude,
  }) async {
    try {
      final response = await _dio.post(
        '$baseUrl/api/v1/iot/panic',
        data: {
          'device_id': deviceId,
          'jamaah_id': jamaahId,
          'latitude': latitude,
          'longitude': longitude,
        },
      );
      
      if (response.statusCode != 200) {
        throw Exception('Failed to send panic alert: ${response.statusCode}');
      }
      
    } catch (e) {
      throw Exception('Failed to send panic alert: $e');
    }
  }
}
```

---

## 6. Battery Optimization Strategy

### A. Adaptive GPS Interval

```dart
class AdaptiveLocationTracker {
  Duration _currentInterval = Duration(seconds: 30);
  
  Duration getOptimalInterval(int batteryLevel, bool isMoving) {
    // Battery critical: reduce frequency
    if (batteryLevel < 20) {
      return Duration(minutes: 2);
    }
    
    // Battery low: moderate frequency
    if (batteryLevel < 40) {
      return Duration(minutes: 1);
    }
    
    // Moving: normal frequency
    if (isMoving) {
      return Duration(seconds: 30);
    }
    
    // Stationary: low frequency
    return Duration(minutes: 5);
  }
}
```

### B. Movement Detection

Gunakan accelerometer untuk deteksi gerakan:
- Jika jamaah tidak bergerak >5 menit → reduce GPS frequency
- Jika deteksi gerakan → kembali ke normal frequency

---

## 7. Configuration & Environment

### A. Environment Variables

**File:** `.env.production`

```env
# IoT Bridge
IOT_BRIDGE_URL=https://iot-bridge.hajjtrack.com
IOT_API_KEY=your_secure_api_key_here

# Tracking Configuration
GPS_INTERVAL_SECONDS=30
GPS_INTERVAL_LOW_BATTERY=120
GEOFENCE_RADIUS_METERS=500

# MQTT (Optional)
MQTT_BROKER=broker.hivemq.com
MQTT_PORT=8883
MQTT_USE_TLS=true
```

### B. Remote Config (Firebase)

Untuk dynamic configuration tanpa app update:

```json
{
  "tracking_interval_normal": 30,
  "tracking_interval_low_battery": 120,
  "geofence_radius": 500,
  "panic_cooldown_seconds": 60,
  "enable_ble_scanning": false,
  "maintenance_mode": false
}
```

---

## 8. Migration Path ke Hardware Gateway

Ketika hardware gateway sudah tersedia:

### Phase 1: Hybrid Mode (Flutter + Hardware Gateway)
```
- Flutter app tetap untuk jamaah dengan smartphone
- Hardware gateway untuk jamaah tanpa smartphone (pakai wristband)
- Backend merge data dari kedua source
```

### Phase 2: Full Hardware (Production)
```
- Flutter app fokus ke UI & fitur lain
- Tracking full via BLE wristband + hardware gateway
- Flutter hanya receive data (read-only)
```

Backend code **tidak perlu diubah** karena protokol sama:
- Endpoint `/api/v1/iot/telemetry` & `/api/v1/iot/panic` tetap sama
- Hanya source berubah: dari Flutter → dari Hardware Gateway

---

## 9. Testing Strategy

### A. Local Testing

1. **Mock Location Service**
   ```dart
   // lib/core/services/mock_location_service.dart
   class MockLocationService {
     Stream<Position> mockJamaahMovement() async* {
       // Simulate jamaah walking from hotel to Masjidil Haram
       final route = [
         Position(latitude: 21.4225, longitude: 39.8262), // Hotel
         Position(latitude: 21.4235, longitude: 39.8252), // Walking...
         Position(latitude: 21.4245, longitude: 39.8242), // Near masjid
       ];
       
       for (var pos in route) {
         await Future.delayed(Duration(seconds: 10));
         yield pos;
       }
     }
   }
   ```

2. **Integration Test**
   ```dart
   testWidgets('Panic button sends alert', (tester) async {
     await tester.pumpWidget(MyApp());
     
     // Long press panic button
     await tester.longPress(find.byType(PanicButton));
     await tester.pump();
     
     // Confirm dialog
     await tester.tap(find.text('Ya, Kirim SOS'));
     await tester.pump();
     
     // Verify API call
     verify(mockIotApi.sendPanicAlert(any)).called(1);
   });
   ```

### B. Field Testing (Arab Saudi)

1. **Pilot Group:** 10-20 jamaah
2. **Duration:** 3-5 hari
3. **Metrics:**
   - Battery drain rate
   - GPS accuracy
   - API success rate
   - Network latency

---

## 10. Dokumentasi untuk Jamaah

### Panduan Penggunaan:

1. **Aktifkan Tracking Sebelum Berangkat**
   - Buka app HajjTrack
   - Tap "Mulai Tracking"
   - Izinkan akses lokasi "Always"

2. **Pakai Panic Button Hanya Saat Darurat**
   - Tahan tombol SOS 2 detik
   - Konfirmasi pengiriman
   - Tunggu petugas datang

3. **Tips Hemat Baterai**
   - Charge HP setiap malam
   - Matikan fitur lain yang tidak perlu
   - Gunakan mode hemat baterai phone

4. **Apa yang Terjadi Jika HP Mati?**
   - Sistem akan tandai sebagai "offline"
   - Petugas akan cek manual via buddy system
   - Last known location tetap tersimpan

---

## 11. Cost Analysis

### Biaya per Jamaah (30 hari operasional):

| Item | Hardware Gateway | Flutter Virtual Gateway |
|---|---|---|
| **Gateway device** | $300 ÷ 200 jamaah = $1.50 | $0 (pakai HP jamaah) |
| **Wristband BLE** | $15-25 | $0 |
| **Data internet** | $5 (shared gateway) | $10 (individual roaming) |
| **Maintenance** | $2 | $0 |
| **Total per jamaah** | **~$23-33** | **~$10** |

### ROI Calculation (1000 jamaah pilot):
- **Hardware:** $23,000 - $33,000
- **Flutter:** $10,000 (hanya data)
- **Savings:** $13,000 - $23,000 untuk pilot phase

---

## 12. Risk Mitigation

| Risk | Probability | Impact | Mitigation |
|---|---|---|---|
| Jamaah lupa charge HP | High | High | Reminder notification, buddy system |
| Data roaming mahal | Medium | Medium | Partner dengan telco, batch upload |
| GPS tidak akurat indoor | Medium | Low | Use last known + manual check-in |
| Jamaah disable tracking | Low | High | Edukasi mandatory, KBIH enforcement |
| Phone stolen/lost | Low | High | Remote wipe, backup di server |

---

## 13. Kesimpulan & Rekomendasi

### ✅ **Gunakan Flutter Virtual Gateway untuk:**
- MVP & Pilot testing (Q3 2026)
- Small-scale deployment (<500 jamaah)
- Budget-constrained KBIH
- Testing backend infrastructure

### ⚠️ **Transisi ke Hardware Gateway untuk:**
- Production scale (>1000 jamaah)
- Jamaah tanpa smartphone
- Mission-critical tracking
- Industrial-grade reliability

### 🎯 **Recommended Timeline:**

```
Juli 2026:  Deploy Flutter virtual gateway (pilot 100 jamaah)
Agustus:    Evaluate hasil pilot, procurement hardware gateway
September:  Integrasi hardware gateway + testing
Haji 2027:  Hybrid deployment (Flutter + Hardware)
Haji 2028:  Full hardware gateway production
```

---

## 14. Resources & Next Steps

### Development Tasks:
- [ ] Implement background location service
- [ ] Integrate IoT Bridge API
- [ ] Add panic button UI
- [ ] Implement offline queue
- [ ] Battery optimization
- [ ] Field testing preparation

### Documentation:
- [ ] User manual (Bahasa Indonesia)
- [ ] API integration guide
- [ ] Testing protocol
- [ ] Troubleshooting guide

### Infrastructure:
- [ ] Deploy IoT Bridge to production
- [ ] Setup MQTT broker (HiveMQ Cloud)
- [ ] Configure monitoring (Sentry)
- [ ] Load testing backend

---

**Document Version:** 1.0
**Last Updated:** 2026-09-03
**Author:** HajjTrack Engineering Team
**Status:** Ready for Implementation
