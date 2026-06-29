import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';

class ApiClient {
  // Gunakan localhost 127.0.0.1 untuk Web, 10.0.2.2 untuk emulator Android
  static const String baseUrl = kIsWeb ? 'http://127.0.0.1:8001/api/v1' : 'http://10.0.2.2:8001/api/v1';

  static Future<Map<String, dynamic>?> login(String email, String password) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': email, 'password': password}),
      );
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
        Uri.parse('$baseUrl/jamaah/dashboard'),
        headers: {'Authorization': 'Bearer $token'},
      );
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['data'];
      }
      return null;
    } catch (e) {
      debugPrint('Error dashboard: $e');
      return null;
    }
  }

  static Future<List<dynamic>> getChecklist(String jamaahId, String token) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/jamaah/checklist'),
        headers: {'Authorization': 'Bearer $token'},
      );
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['data'] ?? [];
      } else {
        debugPrint('Failed to load checklist: ${response.statusCode}');
        return [];
      }
    } catch (e) {
      debugPrint('Error fetching checklist: $e');
      return [];
    }
  }

  static Future<List<dynamic>> getManasikModules(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$baseUrl/jamaah/manasik'),
        headers: {'Authorization': 'Bearer $token'},
      );
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        return data['data'] ?? [];
      } else {
        debugPrint('Failed to load manasik modules: ${response.statusCode}');
        return [];
      }
    } catch (e) {
      debugPrint('Error fetching manasik modules: $e');
      return [];
    }
  }

  static Future<bool> sendPanicAlert(String deviceId, String jamaahId, double lat, double lng) async {
    try {
      final response = await http.post(
        Uri.parse('$baseUrl/iot/panic'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({
          'device_id': deviceId,
          'jamaah_id': jamaahId,
          'latitude': lat,
          'longitude': lng,
        }),
      );
      return response.statusCode == 200;
    } catch (e) {
      debugPrint('Error sending panic alert: $e');
      return false;
    }
  }
}
