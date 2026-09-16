import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

class AuthService {
  static const String _keyToken = 'auth_token';
  static const FlutterSecureStorage _secureStorage = FlutterSecureStorage();
  static const String _keyUserEmail = 'user_email';
  static const String _keyUserName = 'user_name';
  static const String _keyJamaahId = 'jamaah_id';

  static Future<void> saveSession({
    required String token,
    required String email,
    required String userName,
    String? jamaahId,
  }) async {
    final prefs = await SharedPreferences.getInstance();
    await _secureStorage.write(key: _keyToken, value: token);
    await prefs.setString(_keyUserEmail, email);
    await prefs.setString(_keyUserName, userName);
    if (jamaahId != null) {
      await prefs.setString(_keyJamaahId, jamaahId);
    }
  }

  static Future<String?> getToken() async {
    try {
      return await _secureStorage
          .read(key: _keyToken)
          .timeout(const Duration(milliseconds: 250));
    } catch (_) {
      // Test/unsupported platforms may not expose a secure-storage channel.
      // Never fall back to plaintext token; report logged-out state instead.
      return null;
    }
  }

  static Future<String?> getUserEmail() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyUserEmail);
  }

  static Future<String?> getUserName() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyUserName);
  }

  static Future<String?> getJamaahId() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_keyJamaahId);
  }

  static Future<bool> isLoggedIn() async {
    final token = await getToken();
    return token != null && token.isNotEmpty;
  }

  static Future<void> clearSession() async {
    final prefs = await SharedPreferences.getInstance();
    await _secureStorage.delete(key: _keyToken);
    // Hapus legacy plaintext token dari versi lama jika pernah tersimpan.
    await prefs.remove(_keyToken);
    await prefs.remove(_keyUserEmail);
    await prefs.remove(_keyUserName);
    await prefs.remove(_keyJamaahId);
  }
}
