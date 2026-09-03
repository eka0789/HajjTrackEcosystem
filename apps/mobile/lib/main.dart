import 'package:flutter/material.dart';
import 'core/theme/app_theme.dart';
import 'core/services/background_location_service.dart';
import 'features/auth/screens/splash_screen.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Siapkan background service untuk tracking 24/7.
  await BackgroundLocationService.initialize();

  runApp(const HajjTrackApp());
}

class HajjTrackApp extends StatelessWidget {
  const HajjTrackApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'HajjTrack',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      home: const SplashScreen(),
    );
  }
}
