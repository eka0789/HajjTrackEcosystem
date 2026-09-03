import 'package:device_info_plus/device_info_plus.dart';
import 'package:battery_plus/battery_plus.dart';
import 'package:flutter/foundation.dart';
import 'dart:io';

/// Service untuk mendapatkan informasi device
/// Digunakan untuk generate device_id dan monitor battery level
class DeviceInfoService {
  static const String _tag = 'DeviceInfoService';
  static final DeviceInfoPlugin _deviceInfo = DeviceInfoPlugin();
  static final Battery _battery = Battery();

  static String? _cachedDeviceId;

  /// Get unique device ID
  /// Format: PHONE_{platform}_{id}
  /// Example: PHONE_ANDROID_abc123 atau PHONE_IOS_xyz789
  static Future<String> getDeviceId() async {
    // Return cached device ID jika sudah ada
    if (_cachedDeviceId != null) {
      return _cachedDeviceId!;
    }

    try {
      String deviceId;

      if (Platform.isAndroid) {
        AndroidDeviceInfo androidInfo = await _deviceInfo.androidInfo;
        // Use androidId sebagai unique identifier
        deviceId = 'PHONE_ANDROID_${androidInfo.id}';
      } else if (Platform.isIOS) {
        IosDeviceInfo iosInfo = await _deviceInfo.iosInfo;
        // Use identifierForVendor sebagai unique identifier
        deviceId = 'PHONE_IOS_${iosInfo.identifierForVendor ?? 'unknown'}';
      } else {
        // Fallback untuk platform lain
        deviceId = 'PHONE_UNKNOWN_${DateTime.now().millisecondsSinceEpoch}';
      }

      _cachedDeviceId = deviceId;
      debugPrint('$_tag: Device ID: $deviceId');
      return deviceId;
    } catch (e) {
      debugPrint('$_tag: Error getting device ID: $e');
      // Fallback dengan timestamp
      _cachedDeviceId = 'PHONE_FALLBACK_${DateTime.now().millisecondsSinceEpoch}';
      return _cachedDeviceId!;
    }
  }

  /// Get battery level (0-100)
  static Future<int> getBatteryLevel() async {
    try {
      int level = await _battery.batteryLevel;
      return level;
    } catch (e) {
      debugPrint('$_tag: Error getting battery level: $e');
      return 100; // Assume full battery on error
    }
  }

  /// Get battery state (charging, full, discharging)
  static Future<BatteryState> getBatteryState() async {
    try {
      return await _battery.batteryState;
    } catch (e) {
      debugPrint('$_tag: Error getting battery state: $e');
      return BatteryState.unknown;
    }
  }

  /// Check if battery is low (below 20%)
  static Future<bool> isBatteryLow() async {
    int level = await getBatteryLevel();
    return level < 20;
  }

  /// Check if battery is critical (below 10%)
  static Future<bool> isBatteryCritical() async {
    int level = await getBatteryLevel();
    return level < 10;
  }

  /// Get device model name
  static Future<String> getDeviceModel() async {
    try {
      if (Platform.isAndroid) {
        AndroidDeviceInfo androidInfo = await _deviceInfo.androidInfo;
        return '${androidInfo.brand} ${androidInfo.model}';
      } else if (Platform.isIOS) {
        IosDeviceInfo iosInfo = await _deviceInfo.iosInfo;
        return '${iosInfo.name} ${iosInfo.model}';
      }
      return 'Unknown Device';
    } catch (e) {
      debugPrint('$_tag: Error getting device model: $e');
      return 'Unknown Device';
    }
  }

  /// Get OS version
  static Future<String> getOSVersion() async {
    try {
      if (Platform.isAndroid) {
        AndroidDeviceInfo androidInfo = await _deviceInfo.androidInfo;
        return 'Android ${androidInfo.version.release}';
      } else if (Platform.isIOS) {
        IosDeviceInfo iosInfo = await _deviceInfo.iosInfo;
        return 'iOS ${iosInfo.systemVersion}';
      }
      return 'Unknown OS';
    } catch (e) {
      debugPrint('$_tag: Error getting OS version: $e');
      return 'Unknown OS';
    }
  }

  /// Get battery level description untuk UI
  static String getBatteryLevelDescription(int level) {
    if (level >= 80) return 'Sangat Baik';
    if (level >= 50) return 'Baik';
    if (level >= 20) return 'Rendah';
    return 'Kritis';
  }

  /// Stream battery level updates
  static Stream<BatteryState> get onBatteryStateChanged {
    return _battery.onBatteryStateChanged;
  }
}
