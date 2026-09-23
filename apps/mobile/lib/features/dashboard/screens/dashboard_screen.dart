import 'package:flutter/material.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/network/api_client.dart';
import '../../../core/services/auth_service.dart';
import '../../../core/services/device_info_service.dart';
import '../../../core/services/location_service.dart';
import 'kabar_jamaah_screen.dart';
import 'jadwal_haji_screen.dart';
import '../../checklist/screens/checklist_screen.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  bool isLoading = true;
  Map<String, dynamic>? dashboardData;

  @override
  void initState() {
    super.initState();
    _fetchData();
  }

  Future<void> _fetchData() async {
    final token = await AuthService.getToken();

    // Production: no fabricated data — if the gateway fails, show a real
    // error so jamaah (and support) see the truth instead of stale fiction.
    final data = token == null ? null : await ApiClient.getDashboard(token);

    if (mounted) {
      setState(() {
        dashboardData = data;
        isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (isLoading) {
      return const Scaffold(
        backgroundColor: AppTheme.surfaceBackground,
        body: Center(child: CircularProgressIndicator()),
      );
    }

    // Gagal memuat data (offline / gateway down) → tampilkan error jujur,
    // bukan data palsu. Pengguna bisa coba lagi.
    if (dashboardData == null) {
      return Scaffold(
        backgroundColor: AppTheme.surfaceBackground,
        appBar: AppBar(
          backgroundColor: AppTheme.surfaceBackground,
          title: const Text('HajjTrack'),
        ),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.cloud_off_rounded, size: 56, color: AppTheme.onSurfaceVariant),
                const SizedBox(height: 16),
                const Text(
                  'Tidak dapat memuat data dashboard',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                const Text(
                  'Periksa koneksi internet Anda lalu coba lagi.',
                  style: TextStyle(color: AppTheme.onSurfaceVariant),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 24),
                FilledButton.icon(
                  onPressed: () {
                    setState(() => isLoading = true);
                    _fetchData();
                  },
                  icon: const Icon(Icons.refresh_rounded),
                  label: const Text('Coba Lagi'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final profil = Map<String, dynamic>.from(dashboardData?['profil'] ?? {});
    final estimasi = Map<String, dynamic>.from(dashboardData?['estimasi'] ?? {});

    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: _buildAppBar(profil, estimasi),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Banner Hero HajjTrack
            Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 20),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                gradient: const LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [
                    Color(0xFF003D2A),
                    Color(0xFF00563B),
                    Color(0xFF006C4C),
                  ],
                ),
                boxShadow: [
                  BoxShadow(
                    color: AppTheme.primary.withValues(alpha: 0.16),
                    blurRadius: 16,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(20),
                child: Stack(
                  children: [
                    Positioned(
                      right: -20,
                      top: -20,
                      child: Container(
                        width: 120,
                        height: 120,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white.withValues(alpha: 0.04),
                        ),
                      ),
                    ),
                    Positioned(
                      right: 15,
                      bottom: -30,
                      child: Container(
                        width: 90,
                        height: 90,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: const Color(0xFFA0F3D4).withValues(alpha: 0.06),
                        ),
                      ),
                    ),
                    Positioned(
                      right: 16,
                      top: 0,
                      bottom: 0,
                      child: Center(
                        child: Icon(
                          Icons.sensors_rounded,
                          size: 64,
                          color: Colors.white.withValues(alpha: 0.12),
                        ),
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20.0, vertical: 22.0),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            decoration: BoxDecoration(
                              color: AppTheme.secondaryContainer,
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Text(
                              'SMART COMPANION',
                              style: TextStyle(
                                fontSize: 9,
                                fontWeight: FontWeight.w900,
                                color: Color(0xFF6F5100),
                                letterSpacing: 0.5,
                              ),
                            ),
                          ),
                          const SizedBox(height: 8),
                          const Text(
                            'HajjTrack Ecosystem',
                            style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.bold,
                              fontSize: 18,
                              letterSpacing: 0.5,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Panduan & Monitoring Ibadah Terhubung Real-Time',
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: 0.9),
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            _buildReadinessCard(context, estimasi),
            const SizedBox(height: 24),
            _buildPreparationChecklist(context),
            const SizedBox(height: 24),
            _buildManasikModules(context),
            const SizedBox(height: 24),
            _buildQuickHelpCard(context),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar(Map<String, dynamic> profil, Map<String, dynamic> estimasi) {
    final nama = profil['nama'] ?? 'Jamaah';
    final kloter = estimasi['kloter'] ?? '-';
    final tahun = estimasi['tahun'] ?? DateTime.now().year;

    return AppBar(
      backgroundColor: AppTheme.primaryContainer,
      elevation: 0,
      titleSpacing: 16,
      toolbarHeight: 80,
      title: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: Border.all(color: const Color(0xFFA0F3D4), width: 2), // primary-fixed
              color: AppTheme.surface,
            ),
            child: const ClipOval(
              child: Icon(Icons.person, color: AppTheme.primaryContainer, size: 32),
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  "Assalamu'alaikum, $nama",
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w600,
                    color: Colors.white,
                  ),
                ),
                Text(
                  'Haji $tahun · Kloter $kloter',
                  style: TextStyle(
                    fontSize: 14,
                    color: Colors.white.withValues(alpha: 0.9),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
      actions: [
        IconButton(
          icon: const Icon(Icons.notifications, color: Colors.white),
          onPressed: () {
            Navigator.of(context).push(
              MaterialPageRoute(builder: (_) => const KabarJamaahScreen()),
            );
          },
        ),
        const SizedBox(width: 8),
      ],
    );
  }

  Widget _buildReadinessCard(BuildContext context, Map<String, dynamic> estimasi) {
    final hariLagi = estimasi['hari_lagi'] ?? 0;
    return InkWell(
      onTap: () {
        Navigator.of(context).push(
          MaterialPageRoute(builder: (_) => const JadwalHajiScreen()),
        );
      },
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(24),
        decoration: BoxDecoration(
          color: AppTheme.primaryContainer,
          borderRadius: BorderRadius.circular(16),
        ),
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'SKOR KESIAPAN ANDA',
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: Colors.white.withValues(alpha: 0.8),
                  letterSpacing: 1.2,
                ),
              ),
              const SizedBox(height: 4),
              Row(
                crossAxisAlignment: CrossAxisAlignment.baseline,
                textBaseline: TextBaseline.alphabetic,
                children: [
                  Text(
                    '74%',
                    style: Theme.of(context).textTheme.displayLarge?.copyWith(
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    '$hariLagi Hari Menuju Keberangkatan',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: Colors.white.withValues(alpha: 0.8),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: LinearProgressIndicator(
                  value: 0.74,
                  minHeight: 8,
                  backgroundColor: Colors.white.withValues(alpha: 0.2),
                  valueColor: const AlwaysStoppedAnimation<Color>(Color(0xFFA0F3D4)), // primary-fixed
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'Tingkatkan skor dengan menyelesaikan modul manasik.',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: const Color(0xFFA0F3D4),
                ),
              ),
            ],
          ),
          Positioned(
            right: -20,
            top: -20,
            child: Icon(
              Icons.mosque,
              size: 120,
              color: Colors.white.withValues(alpha: 0.1),
            ),
          ),
        ],
      ),
    ),
  );
}

  Widget _buildPreparationChecklist(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Checklist Persiapan',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: AppTheme.onSurface,
                fontWeight: FontWeight.bold,
              ),
            ),
            TextButton(
              onPressed: () {
                Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const ChecklistScreen()),
                );
              },
              child: Text(
                'Lihat Semua',
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: AppTheme.primary,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        _buildChecklistItem(context, title: 'Paspor RI & Visa Haji', subtitle: 'Masa berlaku minimal 6 bulan', isCompleted: true),
        const SizedBox(height: 10),
        _buildChecklistItem(context, title: 'Vaksinasi Meningitis & Polio', subtitle: 'Buku kuning sertifikat internasional', isCompleted: true),
        const SizedBox(height: 10),
        _buildChecklistItem(context, title: 'Pelunasan BIPIH', subtitle: 'Konfirmasi setoran lunas bank penerima', isCompleted: true),
        const SizedBox(height: 10),
        _buildChecklistItem(context, title: 'Manasik Tingkat KUA', subtitle: 'Jadwal bimbingan tatap muka kecamatan', isCompleted: false),
      ],
    );
  }

  Widget _buildChecklistItem(BuildContext context, {required String title, String? subtitle, required bool isCompleted}) {
    final bgColor = isCompleted ? const Color(0xFFE8F5E9) : const Color(0xFFFFF8E1);
    final fgColor = isCompleted ? const Color(0xFF2E7D32) : const Color(0xFFF57F17);
    final icon = isCompleted ? Icons.check_circle : Icons.schedule;
    final statusText = isCompleted ? 'Selesai' : 'Dalam Proses';

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: isCompleted ? const Color(0xFFC8E6C9) : AppTheme.outlineVariant,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.02),
            blurRadius: 6,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: bgColor,
            ),
            child: Icon(icon, color: fgColor, size: 20),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.bold,
                    color: AppTheme.onSurface,
                  ),
                ),
                if (subtitle != null) ...[
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      fontSize: 11,
                      color: AppTheme.onSurfaceVariant,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(width: 10),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: fgColor.withValues(alpha: 0.3)),
            ),
            child: Text(
              statusText,
              style: TextStyle(
                fontSize: 11,
                fontWeight: FontWeight.w700,
                color: fgColor,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildManasikModules(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Modul Manasik',
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: AppTheme.onSurface,
              ),
            ),
            TextButton(
              onPressed: () {},
              child: Text(
                'Eksplorasi',
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: AppTheme.primary,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        GridView.count(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          crossAxisCount: 2,
          mainAxisSpacing: 12,
          crossAxisSpacing: 12,
          childAspectRatio: 1.2,
          children: [
            _buildModuleCard(
              context,
              title: 'Ihram',
              imageAsset: 'assets/images/ihram.png',
              icon: Icons.checkroom,
              statusText: '100% Selesai',
              bgColor: const Color(0xFFD4EDDA),
              fgColor: const Color(0xFF155724),
            ),
            _buildModuleCard(
              context,
              title: 'Thawaf',
              imageAsset: 'assets/images/thawaf.png',
              icon: Icons.autorenew,
              statusText: '100% Selesai',
              bgColor: const Color(0xFFD4EDDA),
              fgColor: const Color(0xFF155724),
            ),
            _buildModuleCard(
              context,
              title: "Sa'i",
              imageAsset: 'assets/images/jumrah.png',
              icon: Icons.directions_walk,
              statusText: '45% Progress',
              bgColor: AppTheme.secondaryContainer,
              fgColor: AppTheme.secondary,
            ),
            _buildModuleCard(
              context,
              title: 'Wukuf',
              imageAsset: 'assets/images/wukuf.png',
              icon: Icons.landscape,
              statusText: 'Belum Dimulai',
              bgColor: const Color(0xFFE2E3E5),
              fgColor: const Color(0xFF383D41),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildModuleCard(BuildContext context, {
    required String title,
    String? imageAsset,
    required IconData icon,
    required String statusText,
    required Color bgColor,
    required Color fgColor,
  }) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.outlineVariant),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.02),
            blurRadius: 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: AppTheme.primaryContainer.withValues(alpha: 0.1),
            ),
            child: ClipOval(
              child: imageAsset != null
                  ? Image.asset(
                      imageAsset,
                      fit: BoxFit.cover,
                      errorBuilder: (ctx, err, stack) => Icon(icon, color: AppTheme.primaryContainer, size: 24),
                    )
                  : Icon(icon, color: AppTheme.primaryContainer, size: 24),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            title,
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: AppTheme.onSurface,
            ),
          ),
          const SizedBox(height: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Text(
              statusText,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.bold,
                color: fgColor,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildQuickHelpCard(BuildContext context) {
    return InkWell(
      onTap: _showPanicDialog,
      borderRadius: BorderRadius.circular(16),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: const Color(0xFFDC2626), // Emergency Red
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: const Color(0xFFDC2626).withValues(alpha: 0.3),
              blurRadius: 12,
              offset: const Offset(0, 4),
            )
          ]
        ),
        child: Row(
          children: [
            Container(
              padding: const EdgeInsets.all(12),
              decoration: const BoxDecoration(
                color: Colors.white,
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.sos_rounded, color: Color(0xFFDC2626), size: 32),
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'TOMBOL DARURAT (SOS)',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Tekan jika Anda tersesat atau butuh pertolongan medis segera.',
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: Colors.white.withValues(alpha: 0.9),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _showPanicDialog() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Kirim Sinyal Darurat?'),
        content: const Text('Lokasi GPS Anda akan dikirimkan ke Command Center dan petugas terdekat akan menjemput Anda. Gunakan HANYA dalam keadaan darurat.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext, false),
            child: const Text('Batal'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFDC2626)),
            onPressed: () => Navigator.pop(dialogContext, true),
            child: const Text('KIRIM SOS', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );

    if (confirmed != true || !mounted) return;

    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Mengirim sinyal SOS...')),
    );

    // Identitas jamaah di-resolve server-side dari token; jamaah_id hanya
    // best-effort (sesi lama bisa belum menyimpannya) — jangan blokir SOS.
    // getValidToken() melakukan session check: token kedaluwarsa di-refresh
    // dulu, jadi sesi lama tidak menggagalkan tombol darurat dengan 401.
    final token = await ApiClient.getValidToken();

    if (token == null) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Data akun tidak lengkap. Silakan login ulang.'),
          backgroundColor: Colors.orange,
        ),
      );
      return;
    }

    // GPS hanya pelengkap — izin ditolak/sinyal hilang TIDAK memblokir SOS.
    final deviceId = await DeviceInfoService.getDeviceId();
    final position = await LocationService.getCurrentLocation();

    if (position == null && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Lokasi GPS tidak tersedia — SOS tetap dikirim tanpa koordinat.'),
          backgroundColor: Colors.orange,
        ),
      );
    }

    final success = await ApiClient.sendPanicAlert(
      deviceId: deviceId,
      lat: position?.latitude,
      lng: position?.longitude,
      token: token,
    );

    if (!mounted) return;

    if (success) {
      showDialog(
        context: context,
        builder: (dialogContext) => AlertDialog(
          icon: const Icon(Icons.check_circle, color: Colors.green, size: 48),
          title: const Text('Sinyal Terkirim'),
          content: const Text('Tetap tenang dan tunggu di lokasi Anda. Petugas sedang menuju ke arah Anda.'),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(dialogContext),
              child: const Text('Mengerti'),
            ),
          ],
        ),
      );
    } else {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Gagal mengirim sinyal darurat. Periksa koneksi Anda.'),
          backgroundColor: Colors.red,
        ),
      );
    }
  }
}
