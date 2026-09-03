import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';

class ApiClient {
  // Override via: flutter run --dart-define=API_BASE_URL=https://api.hajjtrack.id/api/v1
  static const String _apiBaseUrlOverride = String.fromEnvironment('API_BASE_URL');

  // Host resolution untuk Android emulator vs Web/Desktop/iOS
  static const String _host = kIsWeb ? '127.0.0.1' : '10.0.2.2';

  // API Gateway runs on Port 8000
  static const String apiGatewayUrl = _apiBaseUrlOverride != ''
      ? _apiBaseUrlOverride
      : 'http://$_host:8000/api/v1';
  

  static Future<Map<String, dynamic>?> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': email, 'password': password}),
      ).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        return json.decode(response.body);
      }
      return null;
    } catch (e) {
      debugPrint('Error login: $e');
      return null;
    }
  }

  static Future<Map<String, dynamic>?> getDashboard(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/dashboard'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
      ).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['data'];
      }
      return null;
    } catch (e) {
      debugPrint('Error fetching dashboard: $e');
      return null;
    }
  }

  static Future<List<dynamic>> getChecklist(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/checklist'),
        headers: {'Authorization': 'Bearer $token'},
      ).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['data'] ?? [];
      }
      return [];
    } catch (e) {
      debugPrint('Error fetching checklist: $e');
      return [];
    }
  }

  static Future<bool> updateChecklist(String itemId, String status, String token) async {
    try {
      final response = await http.patch(
        Uri.parse('$apiGatewayUrl/jamaah/checklist/$itemId'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: json.encode({'status': status}),
      ).timeout(const Duration(seconds: 5));

      return response.statusCode == 200;
    } catch (e) {
      debugPrint('Error updating checklist: $e');
      return false;
    }
  }

  static Future<List<dynamic>> getManasikModules(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/manasik'),
        headers: {'Authorization': 'Bearer $token'},
      ).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['data'] ?? [];
      }
      return [];
    } catch (e) {
      debugPrint('Error fetching manasik modules: $e');
      return [];
    }
  }

  static Future<bool> completeManasik(String moduleId, int score, String token) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/jamaah/manasik/$moduleId/complete'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: json.encode({'skor_quiz': score}),
      ).timeout(const Duration(seconds: 5));

      return response.statusCode == 200;
    } catch (e) {
      debugPrint('Error completing manasik: $e');
      return false;
    }
  }

  static Future<List<dynamic>> getDocuments(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/documents'),
        headers: {'Authorization': 'Bearer $token'},
      ).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['data'] ?? [];
      }
      return [];
    } catch (e) {
      debugPrint('Error fetching documents: $e');
      return [];
    }
  }

  static Future<bool> sendPanicAlert({
    required String deviceId,
    required String jamaahId,
    required double lat,
    required double lng,
    required String token,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/iot/panic'),
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer $token',
        },
        body: json.encode({
          'device_id': deviceId,
          'jamaah_id': jamaahId,
          'latitude': lat,
          'longitude': lng,
        }),
      ).timeout(const Duration(seconds: 5));

      return response.statusCode == 200;
    } catch (e) {
      debugPrint('Error sending panic alert to IoT Bridge: $e');
      return false;
    }
  }

  /// Send telemetry data ke IoT Bridge untuk periodic location updates
  /// CRITICAL: Method ini untuk Virtual IoT Gateway functionality
  static Future<bool> sendTelemetry({
    required String deviceId,
    required int batteryLevel,
    required double latitude,
    required double longitude,
    required String token,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/iot/telemetry'),
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': const String.fromEnvironment('IOT_API_KEY', defaultValue: 'demo_iot_key'),
        },
        body: json.encode({
          'device_id': deviceId,
          'battery_level': batteryLevel,
          'temperature': 0.0, // Phone tidak punya ambient temperature sensor
          'latitude': latitude,
          'longitude': longitude,
        }),
      ).timeout(const Duration(seconds: 5));

      if (response.statusCode == 200) {
        debugPrint('Telemetry sent successfully: $deviceId @ ($latitude, $longitude) - Battery: $batteryLevel%');
        return true;
      } else {
        debugPrint('Telemetry failed with status: ${response.statusCode}');
        return false;
      }
    } catch (e) {
      debugPrint('Error sending telemetry to IoT Bridge: $e');
      return false;
    }
  }
}
