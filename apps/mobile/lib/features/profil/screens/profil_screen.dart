import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/services/auth_service.dart';
import '../../../../core/services/background_location_service.dart';
import '../../auth/screens/login_screen.dart';
import 'dokumen_screen.dart';
import 'keluarga_screen.dart';
import 'pusat_bantuan_screen.dart';

class ProfilScreen extends StatefulWidget {
  const ProfilScreen({super.key});

  @override
  State<ProfilScreen> createState() => _ProfilScreenState();
}

class _ProfilScreenState extends State<ProfilScreen> {
  String _userName = 'H. Ahmad Fulan';
  String _userEmail = 'jamaah@example.com';

  @override
  void initState() {
    super.initState();
    _loadProfile();
  }

  Future<void> _loadProfile() async {
    final name = await AuthService.getUserName();
    final email = await AuthService.getUserEmail();
    if (mounted) {
      setState(() {
        if (name != null) _userName = name;
        if (email != null) _userEmail = email;
      });
    }
  }

  Future<void> _handleLogout() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Konfirmasi Keluar'),
        content: const Text('Apakah Anda yakin ingin keluar dari akun Anda?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Batal'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.error),
            child: const Text('Keluar', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirm == true) {
      // Stop GPS service before clearing token; otherwise background isolate
      // keeps polling location after logout.
      await BackgroundLocationService.stopTracking();
      await AuthService.clearSession();
      if (mounted) {
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
          (route) => false,
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: _buildAppBar(),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            _buildHeroProfile(context),
            const SizedBox(height: 24),
            _buildStatusGrid(context),
            const SizedBox(height: 24),
            _buildMenuList(context),
            const SizedBox(height: 32),
            _buildFooter(context),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar() {
    return AppBar(
      backgroundColor: AppTheme.surface,
      elevation: 0,
      centerTitle: false,
        title: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: Colors.white,
                boxShadow: [
                  BoxShadow(
                    color: AppTheme.primary.withValues(alpha: 0.1),
                    blurRadius: 6,
                  ),
                ],
              ),
              child: ClipOval(
                child: Image.asset(
                  'assets/images/logo.png',
                  fit: BoxFit.cover,
                  errorBuilder: (ctx, err, stack) => const Icon(Icons.mosque, color: AppTheme.primaryContainer),
                ),
              ),
            ),
            const SizedBox(width: 12),
            const Text(
              'HajjTrack',
              style: TextStyle(
                color: AppTheme.primary,
                fontWeight: FontWeight.bold,
                fontSize: 22,
              ),
            ),
          ],
        ),
    );
  }

  Widget _buildHeroProfile(BuildContext context) {
    return Column(
      children: [
        Stack(
          children: [
            Container(
              width: 96,
              height: 96,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(color: AppTheme.primary, width: 4),
                color: AppTheme.primaryContainer.withValues(alpha: 0.1),
              ),
              child: const Icon(Icons.account_circle, size: 80, color: AppTheme.primaryContainer),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Text(
          _userName,
          style: Theme.of(context).textTheme.titleLarge?.copyWith(
                color: AppTheme.onSurface,
                fontWeight: FontWeight.bold,
              ),
        ),
        const SizedBox(height: 4),
        Text(
          _userEmail,
          style: Theme.of(context).textTheme.labelMedium?.copyWith(
                color: AppTheme.onSurfaceVariant,
              ),
        ),
      ],
    );
  }

  Widget _buildStatusGrid(BuildContext context) {
    return Column(
      children: [
        Container(
          width: double.infinity,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: AppTheme.primaryContainer.withValues(alpha: 0.05),
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.outlineVariant.withValues(alpha: 0.5)),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'NOMOR PORSI',
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: AppTheme.primary,
                      fontWeight: FontWeight.bold,
                    ),
              ),
              const SizedBox(height: 4),
              Text(
                '1300892110',
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      color: AppTheme.primary,
                      fontWeight: FontWeight.bold,
                    ),
              ),
              const SizedBox(height: 4),
              Text(
                'Status: Siap Berangkat (Kloter JTG-14)',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: AppTheme.onSurfaceVariant,
                    ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildMenuList(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 4.0, bottom: 8.0),
          child: Text(
            'PENGATURAN & INFORMASI',
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: AppTheme.onSurfaceVariant,
                  fontWeight: FontWeight.bold,
                ),
          ),
        ),
        Container(
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppTheme.outlineVariant.withValues(alpha: 0.5)),
          ),
          child: Column(
            children: [
              _buildMenuItem(
                context,
                icon: Icons.folder_shared,
                title: 'Dokumen Perjalanan Haji',
                color: AppTheme.primary,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const DokumenScreen()),
                  );
                },
              ),
              const Divider(height: 1, indent: 64),
              _buildMenuItem(
                context,
                icon: Icons.family_restroom,
                title: 'Data Keluarga Terhubung',
                color: AppTheme.primary,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const KeluargaScreen()),
                  );
                },
              ),
              const Divider(height: 1, indent: 64),
              _buildMenuItem(
                context,
                icon: Icons.help_outline,
                title: 'Pusat Bantuan & FAQ',
                color: AppTheme.primary,
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const PusatBantuanScreen()),
                  );
                },
              ),
              const Divider(height: 1, indent: 64),
              _buildMenuItem(
                context,
                icon: Icons.watch,
                title: 'Gelang IoT HajjCare-Link',
                color: AppTheme.primary,
                onTap: () {
                  showDialog(
                    context: context,
                    builder: (ctx) => AlertDialog(
                      title: const Row(
                        children: [
                          Icon(Icons.watch, color: AppTheme.primaryContainer),
                          SizedBox(width: 8),
                          Text('Gelang HajjCare-Link'),
                        ],
                      ),
                      content: const Text(
                        'Device ID: HC-GLG-8821\nMAC Address: 88:21:A4:FE:91\nStatus: Aktif & Terhubung Sinyal GPS/MQTT\nBaterai: 92%',
                      ),
                      actions: [
                        TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('OK')),
                      ],
                    ),
                  );
                },
              ),
              const Divider(height: 1),
              _buildMenuItem(
                context,
                icon: Icons.logout,
                title: 'Keluar (Logout)',
                color: AppTheme.error,
                showTrailing: false,
                onTap: _handleLogout,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildMenuItem(
    BuildContext context, {
    required IconData icon,
    required String title,
    required Color color,
    bool showTrailing = true,
    VoidCallback? onTap,
  }) {
    final bgColor = color == AppTheme.error ? AppTheme.error.withValues(alpha: 0.1) : AppTheme.surfaceContainer;

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Row(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: bgColor,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: color),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Text(
                title,
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      color: color == AppTheme.error ? AppTheme.error : AppTheme.onSurface,
                    ),
              ),
            ),
            if (showTrailing) const Icon(Icons.chevron_right, color: AppTheme.outlineVariant),
          ],
        ),
      ),
    );
  }

  Widget _buildFooter(BuildContext context) {
    return Column(
      children: [
        Text(
          'HajjTrack Mobile v4.2.1-Live',
          style: Theme.of(context).textTheme.labelMedium?.copyWith(
                color: AppTheme.onSurfaceVariant,
              ),
        ),
        const SizedBox(height: 4),
        Text(
          '© 2026 KBIH Al-Amin & TechPartner',
          style: Theme.of(context).textTheme.bodySmall?.copyWith(
                color: AppTheme.outlineVariant,
              ),
        ),
      ],
    );
  }
}
