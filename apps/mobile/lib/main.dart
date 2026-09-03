import 'package:flutter/material.dart';
import 'core/theme/app_theme.dart';
import 'core/services/auth_service.dart';
import 'core/services/background_location_service.dart';
import 'features/auth/screens/login_screen.dart';
import 'features/dashboard/screens/main_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Siapkan background service untuk tracking 24/7.
  // Tracking baru benar-benar berjalan saat jamaah menekan tombol radar
  // di layar Pelacak Lokasi (startTracking manual).
  await BackgroundLocationService.initialize();

  runApp(const HajjTrackApp());
}

class HajjTrackApp extends StatelessWidget {
  const HajjTrackApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'HajjTrack Mobile',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: const AuthCheckWrapper(),
    );
  }
}

class AuthCheckWrapper extends StatefulWidget {
  const AuthCheckWrapper({super.key});

  @override
  State<AuthCheckWrapper> createState() => _AuthCheckWrapperState();
}

class _AuthCheckWrapperState extends State<AuthCheckWrapper> {
  bool _isChecking = true;
  bool _isLoggedIn = false;

  @override
  void initState() {
    super.initState();
    _checkAuth();
  }

  Future<void> _checkAuth() async {
    final loggedIn = await AuthService.isLoggedIn();
    if (mounted) {
      setState(() {
        _isLoggedIn = loggedIn;
        _isChecking = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_isChecking) {
      return const Scaffold(
        backgroundColor: AppTheme.surfaceBackground,
        body: Center(
          child: CircularProgressIndicator(color: AppTheme.primaryContainer),
        ),
      );
    }

    if (_isLoggedIn) {
      return const MainScreen();
    } else {
      return const LoginScreen();
    }
  }
}
