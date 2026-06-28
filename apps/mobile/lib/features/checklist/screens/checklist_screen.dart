import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class ChecklistScreen extends StatelessWidget {
  const ChecklistScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: _buildAppBar(),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Checklist Persiapan',
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                color: AppTheme.onSurface,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Pastikan semua dokumen dan kesehatan Anda siap sebelum keberangkatan.',
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppTheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: 24),
            _buildProgressCard(context),
            const SizedBox(height: 32),
            _buildCategorySection(
              context,
              title: 'Dokumen & Administrasi',
              icon: Icons.description,
              items: [
                _ChecklistItemData(title: 'Paspor', desc: 'Masa berlaku minimal 6 bulan saat berangkat.', isCompleted: true),
                _ChecklistItemData(title: 'Visa', desc: 'Visa Haji dari Kedutaan Arab Saudi.', isCompleted: true),
                _ChecklistItemData(title: 'Pelunasan BIPIH', desc: 'Biaya Perjalanan Ibadah Haji Tahap Akhir.', isCompleted: false),
              ],
            ),
            const SizedBox(height: 32),
            _buildCategorySection(
              context,
              title: 'Kesehatan',
              icon: Icons.medical_services,
              items: [
                _ChecklistItemData(title: 'Vaksin Meningitis', desc: 'Sertifikat Internasional (Buku Kuning).', isCompleted: true),
                _ChecklistItemData(title: 'Tes Kesehatan Tahap 1', desc: 'Pemeriksaan di Puskesmas setempat.', isCompleted: true),
                _ChecklistItemData(title: 'Vaksin Influenza', desc: 'Sangat disarankan untuk perlindungan tambahan.', isCompleted: false),
              ],
            ),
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
              border: Border.all(color: AppTheme.outlineVariant),
            ),
            child: const ClipOval(
              child: Icon(Icons.person, color: AppTheme.primaryContainer),
            ),
          ),
          const SizedBox(width: 12),
          const Text(
            'HajjTrack',
            style: TextStyle(
              color: AppTheme.primary,
              fontWeight: FontWeight.bold,
              fontSize: 24,
            ),
          ),
        ],
      ),
      actions: [
        IconButton(
          icon: const Icon(Icons.notifications, color: AppTheme.onSurfaceVariant),
          onPressed: () {},
        ),
        const SizedBox(width: 8),
      ],
      bottom: PreferredSize(
        preferredSize: const Size.fromHeight(1.0),
        child: Container(
          color: AppTheme.outlineVariant,
          height: 1.0,
        ),
      ),
    );
  }

  Widget _buildProgressCard(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.primaryContainer,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: Colors.white.withValues(alpha: 0.1)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'PROGRESS TOTAL',
                style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: Colors.white,
                  letterSpacing: 1.2,
                ),
              ),
              Text(
                '66%',
                style: Theme.of(context).textTheme.titleMedium?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          ClipRRect(
            borderRadius: BorderRadius.circular(10),
            child: LinearProgressIndicator(
              value: 0.66,
              minHeight: 10,
              backgroundColor: Colors.white.withValues(alpha: 0.2),
              valueColor: const AlwaysStoppedAnimation<Color>(Colors.white),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            '4 dari 6 tugas selesai',
            style: Theme.of(context).textTheme.bodySmall?.copyWith(
              color: Colors.white.withValues(alpha: 0.9),
              fontStyle: FontStyle.italic,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCategorySection(BuildContext context, {required String title, required IconData icon, required List<_ChecklistItemData> items}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Icon(icon, color: AppTheme.primary),
            const SizedBox(width: 8),
            Text(
              title,
              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: AppTheme.onSurface,
                fontWeight: FontWeight.bold,
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        ...items.map((item) => Padding(
          padding: const EdgeInsets.only(bottom: 16.0),
          child: _buildChecklistCard(context, item),
        )),
      ],
    );
  }

  Widget _buildChecklistCard(BuildContext context, _ChecklistItemData item) {
    final bgColor = item.isCompleted ? const Color(0xFFD4EDDA) : const Color(0xFFE2E3E5);
    final fgColor = item.isCompleted ? const Color(0xFF155724) : const Color(0xFF383D41);
    final icon = item.isCompleted ? Icons.check_circle : Icons.radio_button_unchecked;
    final statusText = item.isCompleted ? 'Selesai' : 'Menunggu';
    final cardBorder = item.isCompleted ? Border.all(color: AppTheme.outlineVariant) : Border.all(color: AppTheme.primary.withValues(alpha: 0.2), width: 2);

    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(12),
        border: cardBorder,
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            margin: const EdgeInsets.only(top: 4),
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              color: bgColor,
            ),
            child: Icon(icon, color: fgColor, size: 24),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.title,
                  style: Theme.of(context).textTheme.titleMedium?.copyWith(
                    color: AppTheme.onSurface,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  item.desc,
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 12),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                      decoration: BoxDecoration(
                        color: bgColor,
                        borderRadius: BorderRadius.circular(4),
                      ),
                      child: Text(
                        statusText.toUpperCase(),
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                          color: fgColor,
                        ),
                      ),
                    ),
                    Row(
                      children: [
                        Text(
                          'Lihat Detail',
                          style: Theme.of(context).textTheme.labelMedium?.copyWith(
                            color: AppTheme.primary,
                          ),
                        ),
                        const Icon(Icons.chevron_right, color: AppTheme.primary, size: 16),
                      ],
                    ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ChecklistItemData {
  final String title;
  final String desc;
  final bool isCompleted;

  _ChecklistItemData({required this.title, required this.desc, required this.isCompleted});
}
