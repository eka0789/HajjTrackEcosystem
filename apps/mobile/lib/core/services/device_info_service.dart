import 'dart:io';
import 'dart:math';

import 'package:device_info_plus/device_info_plus.dart';
import 'package:battery_plus/battery_plus.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Service untuk mendapatkan informasi device
/// Digunakan untuk generate device_id dan monitor battery level
class DeviceInfoService {
  static const String _tag = 'DeviceInfoService';
  static const String _installationIdKey = 'installation_id';
  static final DeviceInfoPlugin _deviceInfo = DeviceInfoPlugin();
  static final Battery _battery = Battery();
  static const FlutterSecureStorage _secureStorage = FlutterSecureStorage();

  static String? _cachedDeviceId;

  /// Get stable app-installation ID. Generated once and stored in Android
  /// Keystore/iOS Keychain; never use OS build labels or timestamps as identity.
  static Future<String> getDeviceId() async {
    if (_cachedDeviceId != null) return _cachedDeviceId!;

    try {
      var installationId = await _secureStorage.read(key: _installationIdKey);
      if (installationId == null || installationId.isEmpty) {
        final random = Random.secure();
        installationId = List<int>.generate(16, (_) => random.nextInt(256))
            .map((value) => value.toRadixString(16).padLeft(2, '0'))
            .join();
        await _secureStorage.write(key: _installationIdKey, value: installationId);
      }
      final platform = Platform.isAndroid ? 'ANDROID' : Platform.isIOS ? 'IOS' : 'UNKNOWN';
      _cachedDeviceId = 'PHONE_${platform}_$installationId';
      return _cachedDeviceId!;
    } catch (e) {
      debugPrint('$_tag: Error reading installation ID: $e');
      // A process-local fallback is safer than an OS/build identifier collision;
      // it will be replaced by secure storage on the next successful read.
      _cachedDeviceId ??= 'PHONE_SESSION_${Random.secure().nextInt(1 << 32)}';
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
