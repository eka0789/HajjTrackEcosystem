import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class KeluargaScreen extends StatelessWidget {
  const KeluargaScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final List<Map<String, String>> keluarga = [
      {
        'nama': 'Siti Aminah (Istri)',
        'telepon': '+62 812-3456-7890',
        'relasi': 'Kontak Utama Tanah Air',
        'akses_live': 'Aktif',
      },
      {
        'nama': 'Muhammad Rizky (Anak)',
        'telepon': '+62 857-9988-7766',
        'relasi': 'Kontak Darurat Tambahan',
        'akses_live': 'Aktif',
      },
    ];

    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: AppBar(
        title: const Text('Data Keluarga Terhubung'),
        backgroundColor: AppTheme.surface,
        elevation: 0,
        foregroundColor: AppTheme.primary,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Banner Info
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppTheme.primaryContainer.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppTheme.primaryContainer.withValues(alpha: 0.3)),
            ),
            child: Row(
              children: [
                const Icon(Icons.family_restroom, color: AppTheme.primaryContainer, size: 32),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Akses Pelacakan Lokasi Keluarga',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppTheme.primary),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        'Keluarga di tanah air dapat memantau posisi Anda secara real-time via WhatsApp / browser.',
                        style: TextStyle(fontSize: 12, color: AppTheme.onSurfaceVariant.withValues(alpha: 0.9)),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),

          const Text(
            'Daftar Anggota Keluarga',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppTheme.primary),
          ),
          const SizedBox(height: 12),

          ...keluarga.map((item) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                elevation: 0,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: const BorderSide(color: AppTheme.outlineVariant),
                ),
                child: ListTile(
                  contentPadding: const EdgeInsets.all(16),
                  leading: CircleAvatar(
                    backgroundColor: AppTheme.primaryContainer.withValues(alpha: 0.1),
                    child: const Icon(Icons.person, color: AppTheme.primaryContainer),
                  ),
                  title: Text(
                    item['nama']!,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppTheme.primary),
                  ),
                  subtitle: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const SizedBox(height: 4),
                      Text(item['telepon']!, style: const TextStyle(fontSize: 13)),
                      Text(item['relasi']!, style: const TextStyle(fontSize: 11, color: AppTheme.onSurfaceVariant)),
                    ],
                  ),
                  trailing: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                    decoration: BoxDecoration(
                      color: Colors.green[50],
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Text('Live Track', style: TextStyle(color: Colors.green, fontSize: 11, fontWeight: FontWeight.bold)),
                  ),
                ),
              )),

          const SizedBox(height: 16),
          SizedBox(
            width: double.infinity,
            height: 48,
            child: ElevatedButton.icon(
              onPressed: () {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Link pelacakan WhatsApp berhasil dikirim ke keluarga!')),
                );
              },
              icon: const Icon(Icons.share, color: Colors.white),
              label: const Text('BAGIKAN LINK VIA WHATSAPP', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.green[700],
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
