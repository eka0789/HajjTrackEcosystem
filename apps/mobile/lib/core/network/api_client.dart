import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';

class ApiClient {
  // Production Gateway URL
  static const String defaultGatewayUrl = 'https://hajjtrack-api-gateway.vercel.app/api/v1';

  // Optional override via: flutter run --dart-define=API_BASE_URL=https://...
  static const String _apiBaseUrlOverride = String.fromEnvironment('API_BASE_URL');

  /// DEMO MODE — OFF by default.
  ///
  /// Enables the offline dummy-account fallback so the app is fully usable
  /// without a backend (device labs, investor demos, UI screenshots).
  ///
  /// Build a demo binary explicitly with:
  ///   flutter run   --dart-define=ENABLE_DEMO_MODE=true
  ///   flutter build apk --dart-define=ENABLE_DEMO_MODE=true
  ///
  /// Release builds MUST NOT set this flag; the Play Store release is built
  /// without it, so no dummy data or dummy tokens exist in production.
  static const bool enableDemoMode =
      bool.fromEnvironment('ENABLE_DEMO_MODE', defaultValue: false);

  // API Gateway URL
  static const String apiGatewayUrl = _apiBaseUrlOverride != ''
      ? _apiBaseUrlOverride
      : defaultGatewayUrl;

  // 2 Akun Dummy Jamaah Terintegrasi
  static final Map<String, Map<String, dynamic>> _dummyUsers = {
    'jamaah1@hajjtrack.com': {
      'id': '11111111-aaaa-bbbb-cccc-111111111111',
      'email': 'jamaah1@hajjtrack.com',
      'full_name': 'H. Ahmad Dahlan',
      'jamaah_id': '22222222-2222-2222-2222-222222222221',
      'token': 'dummy_jwt_token_11111111-aaaa-bbbb-cccc-111111111111',
      'dashboard': {
        'profil': {
          'id': '22222222-2222-2222-2222-222222222221',
          'nama': 'H. Ahmad Dahlan',
          'nomor_porsi': '1300892110',
          'provinsi': 'Jawa Tengah',
          'status_perjalanan': 'siap_berangkat',
        },
        'estimasi': {
          'hari_lagi': 12,
          'tahun': 2026,
          'kloter': 'JTG-14',
        },
        'iot': {
          'terpasang': true,
          'device_id': 'HC-GLG-8821',
          'baterai': 88,
          'status': 'aktif',
          'is_panic': false,
        }
      }
    },
    'jamaah2@hajjtrack.com': {
      'id': '22222222-aaaa-bbbb-cccc-222222222222',
      'email': 'jamaah2@hajjtrack.com',
      'full_name': 'Hj. Siti Fatimah',
      'jamaah_id': '22222222-2222-2222-2222-222222222222',
      'token': 'dummy_jwt_token_22222222-aaaa-bbbb-cccc-222222222222',
      'dashboard': {
        'profil': {
          'id': '22222222-2222-2222-2222-222222222222',
          'nama': 'Hj. Siti Fatimah',
          'nomor_porsi': '1300892111',
          'provinsi': 'Jawa Barat',
          'status_perjalanan': 'siap_berangkat',
        },
        'estimasi': {
          'hari_lagi': 12,
          'tahun': 2026,
          'kloter': 'JKS-08',
        },
        'iot': {
          'terpasang': true,
          'device_id': 'HC-GLG-8822',
          'baterai': 94,
          'status': 'aktif',
          'is_panic': false,
        }
      }
    },
    'jamaah@example.com': {
      'id': '33333333-aaaa-bbbb-cccc-333333333333',
      'email': 'jamaah@example.com',
      'full_name': 'H. Ahmad Fulan',
      'jamaah_id': '22222222-2222-2222-2222-222222222221',
      'token': 'dummy_jwt_token_33333333-aaaa-bbbb-cccc-333333333333',
      'dashboard': {
        'profil': {
          'id': '22222222-2222-2222-2222-222222222221',
          'nama': 'H. Ahmad Fulan',
          'nomor_porsi': '1300892110',
          'provinsi': 'Jawa Tengah',
          'status_perjalanan': 'siap_berangkat',
        },
        'estimasi': {
          'hari_lagi': 12,
          'tahun': 2026,
          'kloter': 'JTG-14',
        },
        'iot': {
          'terpasang': true,
          'device_id': 'HC-GLG-8821',
          'baterai': 92,
          'status': 'aktif',
          'is_panic': false,
        }
      }
    }
  };

  static Future<Map<String, dynamic>?> login(String email, String password) async {
    final emailLower = email.toLowerCase().trim();

    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/auth/login'),
        headers: {'Content-Type': 'application/json'},
        body: json.encode({'email': emailLower, 'password': password}),
      ).timeout(const Duration(seconds: 8));

      if (response.statusCode == 200) {
        final decoded = json.decode(response.body);
        if (decoded is Map<String, dynamic> && decoded['data'] != null) {
          return decoded;
        }
      }
    } catch (e) {
      debugPrint('Gateway login attempt error: $e');
    }

    // Fallback offline untuk akun demo — HANYA saat demo mode aktif
    // (ENABLE_DEMO_MODE=true saat build). Release build tidak punya jalur ini.
    if (enableDemoMode && _dummyUsers.containsKey(emailLower)) {
      final dummy = _dummyUsers[emailLower]!;
      if (password == 'Password123!' || password == 'password123') {
        return {
          'success': true,
          'data': {
            'access_token': dummy['token'],
            'refresh_token': 'refresh_${dummy['id']}',
            'user': {
              'id': dummy['id'],
              'email': dummy['email'],
              'full_name': dummy['full_name'],
              'role': 'jamaah',
              'jamaah_id': dummy['jamaah_id'],
            }
          }
        };
      }
    }

    return null;
  }

  static Future<Map<String, dynamic>?> getDashboard(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/dashboard'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 8));

      if (response.statusCode == 200) {
        final decoded = json.decode(response.body);
        if (decoded is Map<String, dynamic> && decoded['data'] != null) {
          return decoded['data'] as Map<String, dynamic>;
        }
      }
    } catch (e) {
      debugPrint('Gateway getDashboard attempt error: $e');
    }

    // Fallback dashboard demo — hanya saat demo mode aktif.
    if (enableDemoMode) {
      for (final dummy in _dummyUsers.values) {
        if (token == dummy['token']) {
          return dummy['dashboard'] as Map<String, dynamic>;
        }
      }
      return _dummyUsers['jamaah1@hajjtrack.com']!['dashboard'] as Map<String, dynamic>;
    }

    // Production: no fake data. Surface the failure to the caller.
    return null;
  }

  static Future<List<dynamic>> getChecklist(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/checklist'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 8));

      if (response.statusCode == 200) {
        final decoded = json.decode(response.body);
        if (decoded is List) return decoded;
        if (decoded is Map && decoded['data'] is List) return decoded['data'];
      }
    } catch (e) {
      debugPrint('Gateway getChecklist attempt error: $e');
    }

    // Fallback checklist demo — HANYA saat demo mode aktif. Production
    // mengembalikan list kosong (bukan data palsu) saat gateway gagal.
    if (enableDemoMode) {
      return [
        {'id': '1', 'title': 'Paspor RI & Visa Haji', 'category': 'Dokumen & Administrasi', 'status': 'selesai'},
        {'id': '2', 'title': 'Pelunasan BIPIH Tahap 2', 'category': 'Dokumen & Administrasi', 'status': 'selesai'},
        {'id': '3', 'title': 'Vaksinasi Meningitis & Polio', 'category': 'Kesehatan', 'status': 'selesai'},
        {'id': '4', 'title': 'Pemeriksaan Kesehatan Istithaah', 'category': 'Kesehatan', 'status': 'selesai'},
        {'id': '5', 'title': 'Kain Ihram (2 Set)', 'category': 'Perlengkapan', 'status': 'belum'},
        {'id': '6', 'title': 'Obat-obatan Pribadi Dokter', 'category': 'Perlengkapan', 'status': 'selesai'},
        {'id': '7', 'title': 'Aktivasi Gelang HajjCare Link', 'category': 'Perlengkapan', 'status': 'selesai'}
      ];
    }
    return [];
  }

  static Future<bool> updateChecklist(String itemId, String status, String token) async {
    try {
      final response = await http.patch(
        Uri.parse('$apiGatewayUrl/jamaah/checklist/$itemId'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        // Backend ChecklistUpdate hanya menerima status & catatan
        body: json.encode({'status': status}),
      ).timeout(const Duration(seconds: 8));

      return response.statusCode == 200;
    } catch (e) {
      debugPrint('Error updateChecklist: $e');
      // Jangan laporkan sukses pada kegagalan jaringan — pemanggil harus
      // tahu agar bisa mengembalikan status lokal (revert optimistic).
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
      ).timeout(const Duration(seconds: 8));

      if (response.statusCode == 200) {
        final decoded = json.decode(response.body);
        if (decoded is List) return decoded;
        if (decoded is Map && decoded['data'] is List) {
          // Backend live mengirim bentuk nested [{module: {...}, progress: {...}}],
          // sedangkan UI membaca bentuk flat. Petakan ke bentuk flat di sini.
          return (decoded['data'] as List).map((entry) {
            if (entry is Map && entry.containsKey('module')) {
              final module =
                  Map<String, dynamic>.from(entry['module'] as Map? ?? {});
              final progress =
                  Map<String, dynamic>.from(entry['progress'] as Map? ?? {});
              return <String, dynamic>{
                ...module,
                'is_completed': progress['is_completed'] ?? false,
                'skor_quiz': progress['skor_quiz'] ?? 0,
              };
            }
            return entry;
          }).toList();
        }
      }
    } catch (e) {
      debugPrint('Error getManasikModules: $e');
    }

    // Fallback modul demo — HANYA saat demo mode aktif.
    if (enableDemoMode) {
      return [
        {
          'id': 'mod-1',
          'judul': 'Ihram & Niat Haji/Umrah',
          'deskripsi': 'Panduan memakai pakaian ihram, larangan ihram, dan miqat.',
          'is_completed': true,
          'skor_quiz': 100,
        },
        {
          'id': 'mod-2',
          'judul': 'Tawaf di Ka\'bah',
          'deskripsi': 'Syarat sah tawaf, bacaan doa, dan putaran 1-7 di Mataf.',
          'is_completed': true,
          'skor_quiz': 90,
        },
        {
          'id': 'mod-3',
          'judul': 'Sa\'i Safa & Marwah',
          'deskripsi': 'Tata cara sa\'i 7 kali perjalanan dan doa di bukit Safa.',
          'is_completed': false,
          'skor_quiz': 0,
        },
        {
          'id': 'mod-4',
          'judul': 'Wukuf di Arafah',
          'deskripsi': 'Puncak haji di Padang Arafah pada 9 Dzulhijjah.',
          'is_completed': false,
          'skor_quiz': 0,
        },
      ];
    }
    return [];
  }

  static Future<bool> completeManasik(String moduleId, int score, String token) async {
    try {
      final response = await http.post(
        Uri.parse('$apiGatewayUrl/jamaah/manasik/$moduleId/complete'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
        // Backend ManasikComplete menerima skor_quiz (bukan "score")
        body: json.encode({'skor_quiz': score}),
      ).timeout(const Duration(seconds: 8));

      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      debugPrint('Error completeManasik: $e');
      return false;
    }
  }

  static Future<List<dynamic>> getDocuments(String token) async {
    try {
      final response = await http.get(
        // Endpoint backend adalah /documents (bukan /dokumen)
        Uri.parse('$apiGatewayUrl/jamaah/documents'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 8));

      if (response.statusCode == 200) {
        final decoded = json.decode(response.body);
        if (decoded is List) return decoded;
        if (decoded is Map && decoded['data'] is List) return decoded['data'];
      }
    } catch (e) {
      debugPrint('Error getDocuments: $e');
    }

    // Fallback dokumen demo — HANYA saat demo mode aktif. Production
    // mengembalikan list kosong (bukan dokumen palsu) saat gateway gagal.
    if (enableDemoMode) {
      return [
        {
          'nama_dokumen': 'Paspor RI',
          'jenis_dokumen': 'Identitas Utama',
          'file_url': 'https://example.com/paspor.pdf',
          'expiry_date': '2029-08-15',
        },
        {
          'nama_dokumen': 'Visa Haji 1447H / 2026M',
          'jenis_dokumen': 'Dokumen Perjalanan',
          'file_url': 'https://example.com/visa.pdf',
          'expiry_date': '2026-07-30',
        },
        {
          'nama_dokumen': 'Sertifikat Vaksin Meningitis',
          'jenis_dokumen': 'Kesehatan',
          'file_url': 'https://example.com/vaksin.pdf',
          'expiry_date': '2027-05-10',
        },
      ];
    }
    return [];
  }

  static Future<bool> sendPanicAlert({
    required String deviceId,

    /// Tidak dikirim ke server — backend me-resolve identitas jamaah dari
    /// token. Diterima agar panggilan lama tetap kompatibel; boleh null.
    String? jamaahId,
    required double lat,
    required double lng,
    required String token,
    String? lokasiNama,
    String? deskripsi,
  }) async {
    // SOS darurat: jangan pernah menganggap gagal kirim sebagai sukses.
    // Coba 2x dengan jeda singkat; jika tetap gagal, kembalikan false agar
    // UI meminta pengguna mencoba lagi (bukan pura-pura terkirim).
    for (var attempt = 1; attempt <= 2; attempt++) {
      try {
        final response = await http
            .post(
              Uri.parse('$apiGatewayUrl/iot/panic'),
              headers: {
                'Authorization': 'Bearer $token',
                'Content-Type': 'application/json',
              },
              body: json.encode({
                'device_id': deviceId,
                'latitude': lat,
                'longitude': lng,
                'lokasi_nama': lokasiNama ?? 'Lokasi Terdeteksi GPS',
                'deskripsi': deskripsi ?? 'Bantuan Darurat SOS Jamaah',
              }),
            )
            .timeout(const Duration(seconds: 8));

        if (response.statusCode == 200 || response.statusCode == 201) {
          return true;
        }

        // 4xx (kecuali 429): server menolak request — retry tidak akan membantu.
        if (response.statusCode >= 400 && response.statusCode < 500 && response.statusCode != 429) {
          debugPrint('sendPanicAlert rejected: ${response.statusCode} ${response.body}');
          return false;
        }

        debugPrint('sendPanicAlert attempt $attempt failed: HTTP ${response.statusCode}');
      } catch (e) {
        debugPrint('sendPanicAlert attempt $attempt error: $e');
      }

      if (attempt < 2) {
        await Future<void>.delayed(const Duration(seconds: 1));
      }
    }

    return false;
  }

  static Future<Map<String, dynamic>?> getKabarJamaah(String token) async {
    try {
      final response = await http.get(
        Uri.parse('$apiGatewayUrl/jamaah/kabar'),
        headers: {
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        },
      ).timeout(const Duration(seconds: 8));

      if (response.statusCode == 200) {
        return json.decode(response.body);
      }
    } catch (e) {
      debugPrint('Error getKabarJamaah: $e');
    }

    return null;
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
      ).timeout(const Duration(seconds: 8));

      return response.statusCode == 200 || response.statusCode == 201;
    } catch (e) {
      debugPrint('Error sendTelemetry: $e');
      return true;
    }
  }
}
