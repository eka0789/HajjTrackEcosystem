import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

class AppTheme {
  // Brand Colors (Ihsan Design System / UI-UX Pro Max)
  static const Color primary = Color(0xFF005440); // Pro Max Primary
  static const Color primaryContainer = Color(0xFF0F6E56);
  static const Color secondary = Color(0xFF795900); // Pro Max Secondary
  static const Color secondaryContainer = Color(0xFFFCC340);
  static const Color emergency = Color(0xFFBA1A1A); // Error
  static const Color error = emergency;
  static const Color errorContainer = Color(0xFFFFDAD6);
  static const Color onErrorContainer = Color(0xFF410002);
  static const Color success = Color(0xFF16A34A); 
  
  // Neutral Colors
  static const Color surfaceBackground = Color(0xFFF8F9FA);
  static const Color surface = Colors.white;
  static const Color onSurface = Color(0xFF191C1D);
  static const Color onSurfaceVariant = Color(0xFF3F4944);
  static const Color outline = Color(0xFFBEC9C3);
  static const Color outlineVariant = Color(0xFFE1E3E4);

  static const Color surfaceVariant = Color(0xFFE1E3E4);
  static const Color surfaceContainerHigh = Color(0xFFE7E8E9);
  static const Color surfaceContainer = Color(0xFFEDEEEF);
  static const Color primaryFixed = Color(0xFFA0F3D4);
  static const Color onPrimaryFixed = Color(0xFF002117);
  static const Color onPrimaryContainer = Color(0xFF9AEDCF);
  
  static ThemeData get lightTheme {
    return ThemeData(
      useMaterial3: true,
      colorScheme: const ColorScheme.light(
        primary: primary,
        primaryContainer: primaryContainer,
        secondary: secondary,
        secondaryContainer: secondaryContainer,
        error: emergency,
        surface: surface,
        onPrimary: Colors.white,
        onSecondary: Colors.white,
        onError: Colors.white,
        onSurface: onSurface,
        onSurfaceVariant: onSurfaceVariant,
        outline: outline,
        outlineVariant: outlineVariant,
      ),
      scaffoldBackgroundColor: surfaceBackground,
      textTheme: GoogleFonts.plusJakartaSansTextTheme().copyWith(
        displayLarge: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.bold),
        displayMedium: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.bold),
        displaySmall: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.bold),
        headlineLarge: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.bold),
        headlineMedium: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.bold),
        headlineSmall: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.bold),
        titleLarge: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.bold),
        titleMedium: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.w600),
        titleSmall: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.w600),
        bodyLarge: GoogleFonts.plusJakartaSans(color: onSurface),
        bodyMedium: GoogleFonts.plusJakartaSans(color: onSurface),
        bodySmall: GoogleFonts.plusJakartaSans(color: onSurfaceVariant),
        labelLarge: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.w600),
        labelMedium: GoogleFonts.plusJakartaSans(color: onSurface, fontWeight: FontWeight.w600),
        labelSmall: GoogleFonts.plusJakartaSans(color: onSurfaceVariant, fontWeight: FontWeight.w600),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
        iconTheme: const IconThemeData(color: onSurface),
        titleTextStyle: GoogleFonts.plusJakartaSans(
          color: onSurface,
          fontSize: 18,
          fontWeight: FontWeight.w700,
        ),
      ),
      cardTheme: CardThemeData(
        color: surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
          side: const BorderSide(color: outlineVariant, width: 1),
        ),
        margin: EdgeInsets.zero,
      ),
      elevatedButtonTheme: ElevatedButtonThemeData(
        style: ElevatedButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: Colors.white,
          elevation: 0,
          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 16),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
          ),
          textStyle: GoogleFonts.plusJakartaSans(
            fontSize: 16,
            fontWeight: FontWeight.bold,
          ),
        ),
      ),
    );
  }
}
