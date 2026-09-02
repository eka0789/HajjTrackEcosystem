import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class PusatBantuanScreen extends StatelessWidget {
  const PusatBantuanScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final List<Map<String, String>> faqs = [
      {
        'tanya': 'Apa yang harus dilakukan jika terpisah dari rombongan kloter?',
        'jawab': 'Tetap tenang dan jangan panik. Buka aplikasi HajjTrack lalu tekan tombol PANIC SOS di halaman Tracker. Petugas KBIH & Karom terdekat akan langsung menerima koordinat lokasi Anda.',
      },
      {
        'tanya': 'Bagaimana cara memastikan Gelang IoT HajjCare-Link terhubung?',
        'jawab': 'Pastikan gelang selalu terpasang di pergelangan tangan. Indikator lampu hijau kedip menandakan sinyal GPS aktif. Status baterai dapat dilihat di layar Tracker.',
      },
      {
        'tanya': 'Bagaimana jika merasa tidak sehat saat ibadah di Masjidil Haram?',
        'jawab': 'Segera temui Pos Kesehatan Indonesia terdekat di sekitar sektor Masjidil Haram atau hubungi tim medis kloter via nomor darurat di bawah ini.',
      },
      {
        'tanya': 'Bagaimana cara mengakses dokumen perjalanan haji digital?',
        'jawab': 'Buka menu Profil lalu pilih "Dokumen Perjalanan Haji" untuk melihat salinan digital Paspor, Visa Haji, dan Sertifikat Vaksinasi.',
      },
    ];

    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: AppBar(
        title: const Text('Pusat Bantuan & FAQ'),
        backgroundColor: AppTheme.surface,
        elevation: 0,
        foregroundColor: AppTheme.primary,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Hotline Call Center Box
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              color: AppTheme.primary,
              borderRadius: BorderRadius.circular(16),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Row(
                  children: [
                    Icon(Icons.headset_mic, color: Colors.white, size: 28),
                    SizedBox(width: 12),
                    Text(
                      'Call Center Hotline 24 Jam',
                      style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  'Layanan Aduan & Bantuan Darurat Petugas Kemenag RI di Tanah Suci.',
                  style: TextStyle(color: Colors.white.withValues(alpha: 0.9), fontSize: 12),
                ),
                const SizedBox(height: 16),
                Row(
                  children: [
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Menghubungi Hotline Kemenag RI (+966-800-1111)')),
                          );
                        },
                        icon: const Icon(Icons.phone, size: 18),
                        label: const Text('Call Kemenag'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: AppTheme.primary,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: ElevatedButton.icon(
                        onPressed: () {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('Menghubungi Tim Medis Kloter (+966-500-3334)')),
                          );
                        },
                        icon: const Icon(Icons.local_hospital, size: 18),
                        label: const Text('Tim Medis'),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.red[600],
                          foregroundColor: Colors.white,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          const Text(
            'Pertanyaan Sering Diajukan (FAQ)',
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppTheme.primary),
          ),
          const SizedBox(height: 12),

          ...faqs.map((faq) => Card(
                margin: const EdgeInsets.only(bottom: 12),
                elevation: 0,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(12),
                  side: const BorderSide(color: AppTheme.outlineVariant),
                ),
                child: ExpansionTile(
                  title: Text(
                    faq['tanya']!,
                    style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: AppTheme.primary),
                  ),
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                      child: Text(
                        faq['jawab']!,
                        style: const TextStyle(fontSize: 13, color: AppTheme.onSurfaceVariant, height: 1.4),
                      ),
                    ),
                  ],
                ),
              )),
        ],
      ),
    );
  }
}
