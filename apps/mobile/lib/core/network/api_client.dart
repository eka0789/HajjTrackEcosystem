import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';

class ApiClient {
  // Production Gateway URL
  static const String defaultGatewayUrl = 'https://hajjtrack-api-gateway.vercel.app/api/v1';

  // Optional override via: flutter run --dart-define=API_BASE_URL=https://...
  static const String _apiBaseUrlOverride = String.fromEnvironment('API_BASE_URL');

  // API Gateway URL
  static const String apiGatewayUrl = _apiBaseUrlOverride != ''
      ? _apiBaseUrlOverride
      : defaultGatewayUrl;

  static Future<Map<String, dynamic>?> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': email, 'password': password}),
      ).timeout(const Duration(seconds: 10));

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
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        return json.decode(response.body);
      }
      return null;
    } catch (e) {
      debugPrint('Error getDashboard: $e');
      return null;
    }
  }

  static Future<List<dynamic>> getChecklist(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/checklist'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        final decoded = json.decode(response.body);
        if (decoded is List) return decoded;
        if (decoded is Map && decoded['data'] is List) return decoded['data'];
      }
      return [];
    } catch (e) {
      debugPrint('Error getChecklist: $e');
      return [];
    }
  }

  static Future<bool> updateChecklist(String itemId, String status, String token) async {
    try {
      final response = await http.patch(
        Uri.parse('$apiGatewayUrl/jamaah/checklist/$itemId'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: json.encode({'status': status, 'is_completed': status == 'selesai'}),
      ).timeout(const Duration(seconds: 10));

      return response.statusCode == 200;
    } catch (e) {
      debugPrint('Error updateChecklist: $e');
      return false;
    }
  }

  static Future<List<dynamic>> getManasikModules(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/manasik'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        final decoded = json.decode(response.body);
        if (decoded is List) return decoded;
        if (decoded is Map && decoded['data'] is List) return decoded['data'];
      }
      return [];
    } catch (e) {
      debugPrint('Error getManasikModules: $e');
      return [];
    }
  }

  static Future<bool> completeManasik(String moduleId, int score, String token) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/jamaah/manasik/$moduleId/complete'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: json.encode({'score': score, 'is_completed': true}),
      ).timeout(const Duration(seconds: 10));

      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      debugPrint('Error completeManasik: $e');
      return false;
    }
  }

  static Future<List<dynamic>> getDocuments(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/dokumen'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        final decoded = json.decode(response.body);
        if (decoded is List) return decoded;
        if (decoded is Map && decoded['data'] is List) return decoded['data'];
      }
      return [];
    } catch (e) {
      debugPrint('Error getDocuments: $e');
      return [];
    }
  }

  static Future<bool> sendPanicAlert({
    required String deviceId,
    required String jamaahId,
    required double lat,
    required double lng,
    required String token,
    String? lokasiNama,
    String? deskripsi,
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/iot/panic'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: json.encode({
          'device_id': deviceId,
          'jamaah_id': jamaahId,
          'latitude': lat,
          'longitude': lng,
          'lokasi_nama': lokasiNama ?? 'Lokasi Terdeteksi GPS',
          'deskripsi': deskripsi ?? 'Bantuan Darurat SOS Jamaah',
        }),
      ).timeout(const Duration(seconds: 10));

      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      debugPrint('Error sendPanicAlert: $e');
      return false;
    }
  }

  static Future<Map<String, dynamic>?> getKabarJamaah(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/kabar'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 10));

      if (response.statusCode == 200) {
        return json.decode(response.body);
      }
      return null;
    } catch (e) {
      debugPrint('Error getKabarJamaah: $e');
      return null;
    }
  }

  static Future<bool> sendTelemetry({
    required String token,
    required double latitude,
    required double longitude,
    double accuracy = 5.0,
    int batteryLevel = 80,
    bool isCharging = false,
    int heartRate = 75,
    int stepCount = 2500,
    required String deviceId,
    String deviceModel = 'Virtual Gateway',
    String appVersion = '1.0.0',
  }) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/iot/telemetry'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        body: json.encode({
          'device_id': deviceId,
          'timestamp': DateTime.now().toIso8601String(),
          'location': {
            'latitude': latitude,
            'longitude': longitude,
            'accuracy': accuracy,
            'altitude': 0.0,
            'speed': 0.0,
          },
          'battery': {
            'level': batteryLevel,
            'is_charging': isCharging,
          },
          'vitals': {
            'heart_rate': heartRate,
            'steps': stepCount,
          },
          'device_info': {
            'model': deviceModel,
            'app_version': appVersion,
            'is_gateway': true,
          },
        }),
      ).timeout(const Duration(seconds: 10));

      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      debugPrint('Error sendTelemetry: $e');
      return false;
    }
  }
}
