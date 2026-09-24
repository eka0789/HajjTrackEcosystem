import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/services/auth_service.dart';

class KabarJamaahScreen extends StatefulWidget {
  const KabarJamaahScreen({super.key});

  @override
  State<KabarJamaahScreen> createState() => _KabarJamaahScreenState();
}

class _KabarJamaahScreenState extends State<KabarJamaahScreen> {
  bool _isLoading = true;
  bool _hasError = false;
  List<Map<String, dynamic>> _updates = [];

  @override
  void initState() {
    super.initState();
    _fetchUpdates();
  }

  Future<void> _fetchUpdates() async {
    setState(() {
      _isLoading = true;
      _hasError = false;
    });

    final token = await AuthService.getToken() ?? '';
    final data = await ApiClient.getJamaahUpdates(token);

    if (!mounted) return;
    setState(() {
      if (data == null) {
        // Gagal memuat — jangan tampilkan data palsu, tampilkan error+retry.
        _hasError = true;
      } else {
        _updates = data
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
      }
      _isLoading = false;
    });
  }

  static String _kategoriLabel(String jenis) {
    switch (jenis) {
      case 'darurat':
        return 'Penting';
      case 'jadwal':
        return 'Jadwal';
      case 'lokasi':
        return 'Lokasi';
      case 'ibadah':
        return 'Ibadah';
      case 'kabar':
      default:
        return 'Kabar';
    }
  }

  static String _formatDate(String? iso) {
    if (iso == null || iso.isEmpty) return '-';
    try {
      final dt = DateTime.parse(iso).toLocal();
      const months = [
        'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
        'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
      ];
      return '${dt.day} ${months[dt.month - 1]} ${dt.year}';
    } catch (_) {
      return iso;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: AppBar(
        title: const Text('Kabar & Pengumuman Haji'),
        backgroundColor: AppTheme.surface,
        elevation: 0,
        foregroundColor: AppTheme.primary,
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_isLoading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_hasError) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.cloud_off, size: 48, color: AppTheme.onSurfaceVariant),
              const SizedBox(height: 12),
              const Text(
                'Gagal memuat kabar terbaru.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 14, color: AppTheme.onSurfaceVariant),
              ),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: _fetchUpdates,
                icon: const Icon(Icons.refresh, size: 18),
                label: const Text('Coba lagi'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: AppTheme.primaryContainer,
                  foregroundColor: AppTheme.onSurface,
                ),
              ),
            ],
          ),
        ),
      );
    }

    if (_updates.isEmpty) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.campaign_outlined, size: 48, color: AppTheme.onSurfaceVariant),
            SizedBox(height: 12),
            Text(
              'Belum ada kabar atau pengumuman.',
              style: TextStyle(fontSize: 14, color: AppTheme.onSurfaceVariant),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _fetchUpdates,
      child: ListView.builder(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(16),
        itemCount: _updates.length,
        itemBuilder: (context, index) {
          final kabar = _updates[index];
          final kategori = _kategoriLabel(
            (kabar['jenis'] ?? 'kabar').toString(),
          );
          final isPenting = kategori == 'Penting';
          final judul = (kabar['judul'] ?? '').toString();
          final isi = (kabar['konten'] ?? '').toString();
          final tanggal = _formatDate(kabar['created_at']?.toString());
          final lokasi = (kabar['lokasi_nama'] ?? '').toString();

          return Card(
            margin: const EdgeInsets.only(bottom: 16),
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: BorderSide(
                color: isPenting
                    ? AppTheme.primaryContainer
                    : AppTheme.outlineVariant,
                width: isPenting ? 1.5 : 1.0,
              ),
            ),
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: isPenting
                              ? AppTheme.primaryContainer.withValues(alpha: 0.1)
                              : AppTheme.surfaceContainer,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          kategori,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: isPenting
                                ? AppTheme.primaryContainer
                                : AppTheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                      Text(
                        tanggal,
                        style: const TextStyle(
                          fontSize: 11,
                          color: AppTheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    judul,
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                      color: AppTheme.primary,
                    ),
                  ),
                  if (lokasi.isNotEmpty) ...[
                    const SizedBox(height: 6),
                    Row(
                      children: [
                        const Icon(
                          Icons.location_on_outlined,
                          size: 14,
                          color: AppTheme.onSurfaceVariant,
                        ),
                        const SizedBox(width: 4),
                        Expanded(
                          child: Text(
                            lokasi,
                            style: const TextStyle(
                              fontSize: 12,
                              color: AppTheme.onSurfaceVariant,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 8),
                  Text(
                    isi,
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppTheme.onSurfaceVariant,
                      height: 1.4,
                    ),
                  ),
                  const SizedBox(height: 12),
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton.icon(
                      onPressed: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(
                            content: Text('Pengumuman disalin ke papan klip'),
                          ),
                        );
                      },
                      icon: const Icon(Icons.share, size: 16),
                      label: const Text('Bagikan'),
                      style: TextButton.styleFrom(
                        foregroundColor: AppTheme.primaryContainer,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
