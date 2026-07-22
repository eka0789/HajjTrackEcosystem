import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class JadwalHajiScreen extends StatelessWidget {
  const JadwalHajiScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final List<Map<String, dynamic>> itinerary = [
      {
        'hari': 'Hari 1-8',
        'lokasi': 'Madinah Al-Munawwarah',
        'kegiatan': 'Shalat Arbain di Masjid Nabawi, Ziarah Raudhah, Pemakaman Baqi, dan Masjid Quba.',
        'status': 'selesai',
      },
      {
        'hari': 'Hari 9',
        'lokasi': 'Miqat Bir Ali - Makkah',
        'kegiatan': 'Ambil miqat & niat ihram di Bir Ali, perjalanan bus menuju Makkah Al-Mukarramah.',
        'status': 'selesai',
      },
      {
        'hari': 'Hari 10-12',
        'lokasi': 'Makkah (Masjidil Haram)',
        'kegiatan': 'Pelaksanaan Tawaf Qudum & Sa\'i, transit di Hotel Al-Eiman Royal.',
        'status': 'aktif',
      },
      {
        'hari': 'Hari 13 (8 Dzulhijjah)',
        'lokasi': 'Persiapan Armuzna - Mina/Arafah',
        'kegiatan': 'Pemberangkatan rombongan bus menuju Padang Arafah untuk persiapan Wukuf.',
        'status': 'mendatang',
      },
      {
        'hari': 'Hari 14 (9 Dzulhijjah)',
        'lokasi': 'Padang Arafah',
        'kegiatan': 'Puncak Wukuf di Arafah, mendengarkan khutbah wukuf, dzikir & doa bersama.',
        'status': 'mendatang',
      },
      {
        'hari': 'Hari 15 (10 Dzulhijjah)',
        'lokasi': 'Muzdalifah & Mina',
        'kegiatan': 'Mabit di Muzdalifah, mengambil batu kerikil, melontar Jumrah Aqabah & Tahallul.',
        'status': 'mendatang',
      },
    ];

    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: AppBar(
        title: const Text('Itinerary Perjalanan Haji'),
        backgroundColor: AppTheme.surface,
        elevation: 0,
        foregroundColor: AppTheme.primary,
      ),
      body: ListView.builder(
        padding: const EdgeInsets.all(16),
        itemCount: itinerary.length,
        itemBuilder: (context, index) {
          final item = itinerary[index];
          final isAktif = item['status'] == 'aktif';
          final isSelesai = item['status'] == 'selesai';

          return IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                SizedBox(
                  width: 32,
                  child: Column(
                    children: [
                      Container(
                        width: 24,
                        height: 24,
                        decoration: BoxDecoration(
                          color: isAktif
                              ? AppTheme.primaryContainer
                              : (isSelesai ? Colors.green : AppTheme.outlineVariant),
                          shape: BoxShape.circle,
                        ),
                        child: Icon(
                          isSelesai ? Icons.check : (isAktif ? Icons.place : Icons.circle),
                          color: Colors.white,
                          size: 14,
                        ),
                      ),
                      if (index != itinerary.length - 1)
                        Expanded(
                          child: Container(
                            width: 2,
                            color: isSelesai ? Colors.green.withValues(alpha: 0.5) : AppTheme.outlineVariant,
                          ),
                        ),
                    ],
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Card(
                    margin: const EdgeInsets.only(bottom: 16),
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                      side: BorderSide(
                        color: isAktif ? AppTheme.primaryContainer : AppTheme.outlineVariant,
                        width: isAktif ? 2.0 : 1.0,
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
                              Text(
                                item['hari']!,
                                style: TextStyle(
                                  fontWeight: FontWeight.bold,
                                  color: isAktif ? AppTheme.primaryContainer : AppTheme.primary,
                                  fontSize: 14,
                                ),
                              ),
                              if (isAktif)
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                  decoration: BoxDecoration(
                                    color: AppTheme.primaryContainer,
                                    borderRadius: BorderRadius.circular(10),
                                  ),
                                  child: const Text('Posisi Saat Ini', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                                ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            item['lokasi']!,
                            style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppTheme.onSurface),
                          ),
                          const SizedBox(height: 8),
                          Text(
                            item['kegiatan']!,
                            style: const TextStyle(fontSize: 13, color: AppTheme.onSurfaceVariant, height: 1.4),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
