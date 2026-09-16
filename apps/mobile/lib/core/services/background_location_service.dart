import 'dart:async';
import 'dart:io';
import 'dart:ui';
import 'package:flutter/foundation.dart';
import 'package:flutter_background_service/flutter_background_service.dart';
import 'package:geolocator/geolocator.dart';
import 'package:permission_handler/permission_handler.dart';
import 'location_service.dart';
import 'telemetry_service.dart';
import 'device_info_service.dart';

/// Service untuk mengelola background location tracking
/// Tracking akan terus berjalan meskipun app di-background atau screen locked
class BackgroundLocationService {
  static const String _tag = 'BackgroundLocationService';
  
  /// Initialize background service
  /// Harus dipanggil sekali saat app startup (di main.dart)
  static Future<void> initialize() async {
    try {
      final service = FlutterBackgroundService();

      await service.configure(
        androidConfiguration: AndroidConfiguration(
          onStart: onStart,
          autoStart: false, // Manual start via startTracking()
          isForegroundMode: true, // Run as foreground service dengan notification
          notificationChannelId: 'hajjtrack_location_tracking',
          initialNotificationTitle: 'HajjTrack Tracking Aktif',
          initialNotificationContent: 'Memantau lokasi Anda untuk keamanan',
          foregroundServiceNotificationId: 888,
        ),
        iosConfiguration: IosConfiguration(
          autoStart: false,
          onForeground: onStart,
          onBackground: onIosBackground,
        ),
      );

      debugPrint('$_tag: Background service initialized');
    } catch (e) {
      debugPrint('$_tag: Error initializing background service: $e');
    }
  }

  /// Start background tracking
  static Future<bool> startTracking() async {
    try {
      // Request location permission first (from main isolate, jadi boleh prompt)
      bool hasPermission = await LocationService.requestPermission();
      if (!hasPermission) {
        debugPrint('$_tag: Cannot start tracking - no location permission');
        return false;
      }

      // Android 13+ / iOS: minta izin notifikasi agar notifikasi
      // foreground service tetap tampil ke pengguna.
      if (!kIsWeb && (Platform.isAndroid || Platform.isIOS)) {
        final status = await Permission.notification.request();
        debugPrint('$_tag: Notification permission: $status');
      }

      final service = FlutterBackgroundService();
      bool isRunning = await service.isRunning();

      if (isRunning) {
        debugPrint('$_tag: Background service already running');
        return true;
      }

      final started = await service.startService();
      debugPrint('$_tag: Background tracking start requested: $started');
      return started;
    } catch (e) {
      debugPrint('$_tag: Error starting tracking: $e');
      return false;
    }
  }

  /// Stop background tracking
  static Future<void> stopTracking() async {
    try {
      final service = FlutterBackgroundService();
      bool isRunning = await service.isRunning();

      if (!isRunning) {
        debugPrint('$_tag: Background service not running');
        return;
      }

      service.invoke('stop');
      debugPrint('$_tag: Background tracking stopped');
    } catch (e) {
      debugPrint('$_tag: Error stopping tracking: $e');
    }
  }

  /// Check if tracking is running
  static Future<bool> isTracking() async {
    try {
      final service = FlutterBackgroundService();
      return await service.isRunning();
    } catch (e) {
      debugPrint('$_tag: Error checking tracking status: $e');
      return false;
    }
  }

  /// Main entry point untuk background service (Android & iOS foreground)
  @pragma('vm:entry-point')
  static void onStart(ServiceInstance service) async {
    debugPrint('$_tag: Background service started');

    // Wajib: daftarkan plugin (geolocator, dll) di isolate background
    DartPluginRegistrant.ensureInitialized();

    Timer? timer;
    bool stopRequested = false;

    // Listen untuk stop command dari UI
    service.on('stop').listen((event) {
      stopRequested = true;
      timer?.cancel();
      service.stopSelf();
      debugPrint('$_tag: Service stopped by user');
    });

    // Satu siklus tracking: ambil lokasi, kirim telemetry, lalu jadwalkan
    // tick berikutnya dengan interval adaptif (baterai + pergerakan).
    // Memakai one-shot timer berulang (bukan Timer.periodic) supaya interval
    // bisa berubah tiap siklus tanpa nested timer yang sulit dibatalkan.
    Future<void> tick() async {
      if (stopRequested) return;

      Duration nextDelay = const Duration(seconds: 30);

      try {
        // Jeda tracking jika baterai hampir habis (<5%)
        bool shouldTrack = await TelemetryService.shouldTrack();
        if (shouldTrack) {
          // getCurrentLocationQuiet: tidak memicu prompt permission dari
          // background isolate (prompt hanya boleh dari UI).
          Position? position = await LocationService.getCurrentLocationQuiet();
          if (position != null) {
            bool sent = await TelemetryService.sendTelemetry(position: position);

            int batteryLevel = await DeviceInfoService.getBatteryLevel();
            bool isMoving = TelemetryService.isDeviceMoving(position);

            nextDelay = TelemetryService.getOptimalInterval(
              batteryLevel: batteryLevel,
              isMoving: isMoving,
            );

            debugPrint('$_tag: Lat ${position.latitude.toStringAsFixed(6)}, '
                'Lng ${position.longitude.toStringAsFixed(6)}, '
                'Battery $batteryLevel%, sent: $sent, next: ${nextDelay.inSeconds}s');
          } else {
            // Tidak ada fix GPS — coba lagi 30 detik kemudian
            nextDelay = const Duration(seconds: 30);
            debugPrint('$_tag: No GPS fix, retrying in 30s');
          }
        } else {
          // Baterai kritis — ulangi dalam 5 menit
          nextDelay = const Duration(minutes: 5);
        }
      } catch (e) {
        debugPrint('$_tag: Error in tracking tick: $e');
        nextDelay = const Duration(seconds: 30);
      }

      if (!stopRequested) {
        timer = Timer(nextDelay, tick);
      }
    }

    // Mulai tick pertama setelah 1 detik agar plugin channel siap
    timer = Timer(const Duration(seconds: 1), tick);
  }

  /// iOS background entry point
  @pragma('vm:entry-point')
  static Future<bool> onIosBackground(ServiceInstance service) async {
    debugPrint('$_tag: iOS background mode');
    DartPluginRegistrant.ensureInitialized();
    // iOS background tracking punya limitasi OS:
    // gunakan significant location change agar tetap hemat baterai.
    // Untuk MVP, tracking lanjut dijalankan saat app di foreground.
    return true;
  }

  /// Update tracking interval dynamically
  static Future<void> updateInterval(Duration newInterval) async {
    try {
      final service = FlutterBackgroundService();
      service.invoke('updateInterval', {
        'interval': newInterval.inSeconds,
      });
      debugPrint('$_tag: Interval updated to ${newInterval.inSeconds}s');
    } catch (e) {
      debugPrint('$_tag: Error updating interval: $e');
    }
  }

  /// Get current tracking status untuk UI
  static Future<Map<String, dynamic>> getTrackingStatus() async {
    try {
      bool isRunning = await isTracking();
      
      if (!isRunning) {
        return {
          'is_tracking': false,
          'message': 'Tracking tidak aktif',
        };
      }

      final telemetryStatus = await TelemetryService.getTelemetryStatus();
      
      return {
        'is_tracking': true,
        'message': 'Tracking aktif',
        'battery_level': telemetryStatus['battery_level'],
        'has_location': telemetryStatus['has_location'],
        'latitude': telemetryStatus['latitude'],
        'longitude': telemetryStatus['longitude'],
        'accuracy': telemetryStatus['accuracy'],
      };
    } catch (e) {
      debugPrint('$_tag: Error getting tracking status: $e');
      return {
        'is_tracking': false,
        'message': 'Error mengecek status',
        'error': e.toString(),
      };
    }
  }
}
