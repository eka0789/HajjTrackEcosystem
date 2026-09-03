import 'package:geolocator/geolocator.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:flutter/foundation.dart';

/// Service untuk mengelola GPS location tracking
/// Handles permission requests, location updates, dan error handling
class LocationService {
  static const String _tag = 'LocationService';
  
  /// Check apakah location service enabled di device
  static Future<bool> isLocationServiceEnabled() async {
    try {
      return await Geolocator.isLocationServiceEnabled();
    } catch (e) {
      debugPrint('$_tag: Error checking location service: $e');
      return false;
    }
  }

  /// Check status location permission
  static Future<LocationPermission> checkPermission() async {
    try {
      return await Geolocator.checkPermission();
    } catch (e) {
      debugPrint('$_tag: Error checking permission: $e');
      return LocationPermission.denied;
    }
  }

  /// Request location permission dari user
  /// Returns true jika permission granted
  static Future<bool> requestPermission() async {
    try {
      // Check if location service is enabled
      bool serviceEnabled = await isLocationServiceEnabled();
      if (!serviceEnabled) {
        debugPrint('$_tag: Location service is disabled');
        return false;
      }

      // Check current permission
      LocationPermission permission = await checkPermission();

      // If permission denied, request it
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) {
          debugPrint('$_tag: Location permission denied by user');
          return false;
        }
      }

      // If permission denied forever, cannot proceed
      if (permission == LocationPermission.deniedForever) {
        debugPrint('$_tag: Location permission denied forever. User must enable in settings.');
        return false;
      }

      // For background tracking, request always permission
      if (permission == LocationPermission.whileInUse) {
        // Try to upgrade to always permission for background tracking
        var status = await Permission.locationAlways.request();
        if (status.isDenied || status.isPermanentlyDenied) {
          debugPrint('$_tag: Background location permission not granted, using while-in-use');
        }
      }

      debugPrint('$_tag: Location permission granted: $permission');
      return true;
    } catch (e) {
      debugPrint('$_tag: Error requesting permission: $e');
      return false;
    }
  }

  /// Get current GPS position
  /// Returns null jika gagal mendapatkan location
  static Future<Position?> getCurrentLocation() async {
    try {
      // Ensure permission granted
      bool hasPermission = await requestPermission();
      if (!hasPermission) {
        debugPrint('$_tag: Permission not granted, cannot get location');
        return null;
      }

      return await getCurrentLocationQuiet();
    } catch (e) {
      debugPrint('$_tag: Error getting current location: $e');
      return null;
    }
  }

  /// Get current GPS position TANPA memicu dialog permission.
  /// Dipakai dari background isolate (background service) di mana prompt
  /// permission tidak boleh dimunculkan. Hanya membaca fix jika izin sudah ada.
  static Future<Position?> getCurrentLocationQuiet() async {
    try {
      LocationPermission permission = await checkPermission();
      if (permission == LocationPermission.denied ||
          permission == LocationPermission.deniedForever) {
        debugPrint('$_tag: Permission not granted (quiet), cannot get location');
        return null;
      }

      // Get current position with high accuracy
      Position position = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
        timeLimit: const Duration(seconds: 10),
      );

      debugPrint('$_tag: Got location: ${position.latitude}, ${position.longitude}');
      return position;
    } catch (e) {
      debugPrint('$_tag: Error getting current location (quiet): $e');
      return null;
    }
  }

  /// Get location stream untuk real-time tracking
  /// Stream akan emit Position setiap kali lokasi berubah
  static Stream<Position> getLocationStream({
    int distanceFilter = 10, // Update every 10 meters
  }) {
    return Geolocator.getPositionStream(
      locationSettings: LocationSettings(
        accuracy: LocationAccuracy.high,
        distanceFilter: distanceFilter,
      ),
    );
  }

  /// Get distance between two coordinates in meters
  static double getDistanceBetween({
    required double startLat,
    required double startLng,
    required double endLat,
    required double endLng,
  }) {
    return Geolocator.distanceBetween(
      startLat,
      startLng,
      endLat,
      endLng,
    );
  }

  /// Check if location is inside geofence
  /// Returns true jika location berada dalam radius dari center
  static bool isInsideGeofence({
    required double centerLat,
    required double centerLng,
    required double radiusMeters,
    required double currentLat,
    required double currentLng,
  }) {
    double distance = getDistanceBetween(
      startLat: centerLat,
      startLng: centerLng,
      endLat: currentLat,
      endLng: currentLng,
    );
    return distance <= radiusMeters;
  }

  /// Get location accuracy description untuk UI
  static String getAccuracyDescription(Position position) {
    final accuracy = position.accuracy;
    if (accuracy <= 10) return 'Sangat Akurat';
    if (accuracy <= 30) return 'Akurat';
    if (accuracy <= 100) return 'Cukup Akurat';
    return 'Kurang Akurat';
  }

  /// Check if position is valid (not null coordinates)
  static bool isValidPosition(Position? position) {
    if (position == null) return false;
    // Check if coordinates are not 0,0 (invalid GPS)
    if (position.latitude == 0.0 && position.longitude == 0.0) return false;
    // Check if accuracy is reasonable (less than 500 meters)
    if (position.accuracy > 500) return false;
    return true;
  }

  /// Open app settings untuk enable location permission
  static Future<void> openLocationSettings() async {
    try {
      await Geolocator.openLocationSettings();
    } catch (e) {
      debugPrint('$_tag: Error opening location settings: $e');
    }
  }

  /// Open app settings untuk manage permissions
  static Future<void> openAppSettings() async {
    try {
      await Geolocator.openAppSettings();
    } catch (e) {
      debugPrint('$_tag: Error opening app settings: $e');
    }
  }
}
