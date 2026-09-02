import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class KabarJamaahScreen extends StatelessWidget {
  const KabarJamaahScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final List<Map<String, String>> kabarList = [
      {
        'judul': 'Pengumuman Jadwal Manasik Akbar Kloter JTG-14',
        'kategori': 'Penting',
        'tanggal': '22 Juli 2026',
        'isi': 'Seluruh jamaah haji Kloter JTG-14 diharapkan berkumpul di Gedung KBIH Al-Amin pada hari Sabtu pukul 08:00 WIB untuk mengikuti manasik akbar penutupan sebelum keberangkatan ke embarkasi.',
      },
      {
        'judul': 'Pemeriksaan Kesehatan Akhir & Pembagian Gelang IoT',
        'kategori': 'Kesehatan',
        'tanggal': '20 Juli 2026',
        'isi': 'Pembagian gelang kesehatan pintar HajjCare-Link dan tes kesehatan akhir akan dilaksanakan di Puskesmas Pembantu. Mohon membawa buku kuning vaksinasi.',
      },
      {
        'judul': 'Imbauan Menghadapi Cuaca Panas Ekstrem di Makkah',
        'kategori': 'Himbauan',
        'tanggal': '18 Juli 2026',
        'isi': 'Tim kesehatan mengimbau jamaah untuk selalu meminum air zam-zam teratur, menggunakan payung pelindung, dan menyemprotkan semprotan air ke wajah selama berada di area terbuka Makkah.',
      },
    ];

    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: AppBar(
        title: const Text('Kabar & Pengumuman Haji'),
        backgroundColor: AppTheme.surface,
        elevation: 0,
        foregroundColor: AppTheme.primary,
      ),
      body: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: kabarList.length,
        itemBuilder: (context, index) {
          final kabar = kabarList[index];
          final isPenting = kabar['kategori'] == 'Penting';

          return Card(
            margin: const EdgeInsets.only(bottom: 16),
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(14),
              side: BorderSide(
                color: isPenting ? AppTheme.primaryContainer : AppTheme.outlineVariant,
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
                        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                        decoration: BoxDecoration(
                          color: isPenting ? AppTheme.primaryContainer.withValues(alpha: 0.1) : AppTheme.surfaceContainer,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          kabar['kategori']!,
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.bold,
                            color: isPenting ? AppTheme.primaryContainer : AppTheme.onSurfaceVariant,
                          ),
                        ),
                      ),
                      Text(
                        kabar['tanggal']!,
                        style: const TextStyle(fontSize: 11, color: AppTheme.onSurfaceVariant),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  Text(
                    kabar['judul']!,
                    style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primary),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    kabar['isi']!,
                    style: const TextStyle(fontSize: 13, color: AppTheme.onSurfaceVariant, height: 1.4),
                  ),
                  const SizedBox(height: 12),
                  Align(
                    alignment: Alignment.centerRight,
                    child: TextButton.icon(
                      onPressed: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          const SnackBar(content: Text('Pengumuman disalin ke papan klip')),
                        );
                      },
                      icon: const Icon(Icons.share, size: 16),
                      label: const Text('Bagikan'),
                      style: TextButton.styleFrom(foregroundColor: AppTheme.primaryContainer),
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
