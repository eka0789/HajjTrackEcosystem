import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';

class ApiClient {
  // Gunakan localhost 10.0.2.2 untuk emulator Android jika api-gateway run di 8001
  static const String baseUrl = 'http://10.0.2.2:8001/api/v1';

  static Future<List<dynamic>> getChecklist(String jamaahId) async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/jamaah/$jamaahId/checklist'));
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

  static Future<List<dynamic>> getManasikModules() async {
    try {
      final response = await http.get(Uri.parse('$baseUrl/kbih/manasik'));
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
