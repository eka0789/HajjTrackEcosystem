import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';
import '../network/api_client.dart';
import 'auth_service.dart';
import 'device_info_service.dart';
import 'location_service.dart';

/// Service untuk mengelola pengiriman telemetry data ke IoT Bridge
/// Handles periodic location updates, offline queueing, dan battery-aware tracking
class TelemetryService {
  static const String _tag = 'TelemetryService';
  
  /// Send single telemetry data ke IoT Bridge
  /// Returns true jika berhasil terkirim
  static Future<bool> sendTelemetry({
    Position? position,
    bool forceUpdate = false,
  }) async {
    try {
      // Get current position jika tidak di-provide
      position ??= await LocationService.getCurrentLocation();
      
      if (position == null) {
        debugPrint('$_tag: Cannot send telemetry - no GPS location');
        return false;
      }

      // Validate position
      if (!LocationService.isValidPosition(position)) {
        debugPrint('$_tag: Invalid GPS position, skipping telemetry');
        return false;
      }

      // Get device info
      final deviceId = await DeviceInfoService.getDeviceId();
      final batteryLevel = await DeviceInfoService.getBatteryLevel();
      final token = await AuthService.getToken();

      if (token == null) {
        debugPrint('$_tag: No auth token, cannot send telemetry');
        return false;
      }

      // Send to IoT Bridge
      final success = await ApiClient.sendTelemetry(
        deviceId: deviceId,
        batteryLevel: batteryLevel,
        latitude: position.latitude,
        longitude: position.longitude,
        token: token,
      );

      if (success) {
        debugPrint('$_tag: Telemetry sent successfully - '
            'Lat: ${position.latitude.toStringAsFixed(6)}, '
            'Lng: ${position.longitude.toStringAsFixed(6)}, '
            'Battery: $batteryLevel%');
      } else {
        debugPrint('$_tag: Failed to send telemetry');
      }

      return success;
    } catch (e) {
      debugPrint('$_tag: Error sending telemetry: $e');
      return false;
    }
  }

  /// Get optimal tracking interval berdasarkan battery level dan movement
  /// Returns Duration untuk next tracking interval
  static Duration getOptimalInterval({
    required int batteryLevel,
    bool isMoving = true,
  }) {
    // Battery critical (<10%) - sangat jarang update
    if (batteryLevel < 10) {
      return const Duration(minutes: 5);
    }

    // Battery low (10-20%) - reduce frequency
    if (batteryLevel < 20) {
      return const Duration(minutes: 2);
    }

    // Battery medium (20-40%) - moderate frequency
    if (batteryLevel < 40) {
      return const Duration(minutes: 1);
    }

    // Battery good (40%+)
    // If moving - normal frequency
    if (isMoving) {
      return const Duration(seconds: 30);
    }

    // If stationary - low frequency
    return const Duration(minutes: 3);
  }

  /// Check if device is moving berdasarkan speed
  /// Returns true jika device bergerak
  static bool isDeviceMoving(Position position) {
    // If speed > 0.5 m/s (approx 1.8 km/h), consider as moving
    return position.speed > 0.5;
  }

  /// Get tracking interval description untuk UI
  static String getIntervalDescription(Duration interval) {
    if (interval.inSeconds < 60) {
      return '${interval.inSeconds} detik';
    }
    return '${interval.inMinutes} menit';
  }

  /// Send telemetry with battery-aware interval
  /// Returns true jika berhasil
  static Future<bool> sendBatteryAwareTelemetry() async {
    try {
      final position = await LocationService.getCurrentLocation();
      if (position == null) return false;

      final batteryLevel = await DeviceInfoService.getBatteryLevel();
      final isMoving = isDeviceMoving(position);

      // Get optimal interval untuk log
      final interval = getOptimalInterval(
        batteryLevel: batteryLevel,
        isMoving: isMoving,
      );

      debugPrint('$_tag: Battery: $batteryLevel%, Moving: $isMoving, '
          'Next interval: ${getIntervalDescription(interval)}');

      return await sendTelemetry(position: position);
    } catch (e) {
      debugPrint('$_tag: Error in battery-aware telemetry: $e');
      return false;
    }
  }

  /// Check if should send telemetry berdasarkan battery level
  /// Returns true jika battery cukup untuk tracking
  static Future<bool> shouldTrack() async {
    try {
      final batteryLevel = await DeviceInfoService.getBatteryLevel();
      
      // Don't track jika battery critical (<5%)
      if (batteryLevel < 5) {
        debugPrint('$_tag: Battery critical ($batteryLevel%), pausing tracking');
        return false;
      }

      return true;
    } catch (e) {
      debugPrint('$_tag: Error checking tracking condition: $e');
      return true; // Default to tracking on error
    }
  }

  /// Get telemetry status untuk UI display
  static Future<Map<String, dynamic>> getTelemetryStatus() async {
    try {
      final position = await LocationService.getCurrentLocation();
      final batteryLevel = await DeviceInfoService.getBatteryLevel();
      final deviceId = await DeviceInfoService.getDeviceId();
      
      bool hasValidLocation = LocationService.isValidPosition(position);
      bool canTrack = await shouldTrack();
      
      return {
        'device_id': deviceId,
        'battery_level': batteryLevel,
        'has_location': hasValidLocation,
        'can_track': canTrack,
        'latitude': position?.latitude,
        'longitude': position?.longitude,
        'accuracy': position?.accuracy,
        'speed': position?.speed,
        'timestamp': position?.timestamp,
      };
    } catch (e) {
      debugPrint('$_tag: Error getting telemetry status: $e');
      return {
        'device_id': 'unknown',
        'battery_level': 0,
        'has_location': false,
        'can_track': false,
      };
    }
  }
}
