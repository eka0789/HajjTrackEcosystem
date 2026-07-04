import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class ManasikScreen extends StatelessWidget {
  const ManasikScreen({super.key});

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
            _buildHeroImage(context),
            const SizedBox(height: 24),
            _buildSearchBar(context),
            const SizedBox(height: 24),
            _buildContinueLearningCard(context),
            const SizedBox(height: 24),
            _buildModulesGrid(context),
            const SizedBox(height: 24),
            _buildLearningStats(context),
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
              color: AppTheme.surfaceBackground,
            ),
            child: const ClipOval(
              child: Icon(Icons.mosque, color: AppTheme.primaryContainer),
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
          icon: const Icon(Icons.notifications, color: AppTheme.primary),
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

  Widget _buildSearchBar(BuildContext context) {
    return Container(
      height: 56,
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.outlineVariant),
      ),
      child: Row(
        children: [
          const SizedBox(width: 16),
          const Icon(Icons.search, color: AppTheme.onSurfaceVariant),
          const SizedBox(width: 12),
          Expanded(
            child: TextField(
              decoration: InputDecoration(
                hintText: 'Cari materi manasik...',
                hintStyle: Theme.of(context).textTheme.bodyLarge?.copyWith(
                  color: AppTheme.onSurfaceVariant,
                ),
                border: InputBorder.none,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildHeroImage(BuildContext context) {
    return Container(
      height: 180,
      width: double.infinity,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        image: const DecorationImage(
          image: AssetImage('assets/images/manasik_illustration.png'),
          fit: BoxFit.cover,
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.1),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
    );
  }

  Widget _buildContinueLearningCard(BuildContext context) {
    return Container(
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
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(16),
                ),
                child: Text(
                  'SEDANG DIPELAJARI',
                  style: Theme.of(context).textTheme.labelMedium?.copyWith(
                    color: Colors.white,
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'Wukuf di Arafah',
                style: Theme.of(context).textTheme.titleLarge?.copyWith(
                  color: Colors.white,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(10),
                      child: LinearProgressIndicator(
                        value: 0.5,
                        minHeight: 8,
                        backgroundColor: Colors.white.withValues(alpha: 0.3),
                        valueColor: const AlwaysStoppedAnimation<Color>(Colors.white),
                      ),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    '50%',
                    style: Theme.of(context).textTheme.labelMedium?.copyWith(
                      color: Colors.white,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              ElevatedButton.icon(
                onPressed: () {},
                icon: const Icon(Icons.play_arrow, color: AppTheme.primary),
                label: const Text('Lanjutkan Belajar'),
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.white,
                  foregroundColor: AppTheme.primary,
                  elevation: 0,
                  padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                ),
              ),
            ],
          ),
          Positioned(
            right: -24,
            bottom: -24,
            child: Icon(
              Icons.mosque,
              size: 140,
              color: Colors.white.withValues(alpha: 0.1),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildModulesGrid(BuildContext context) {
    return GridView.count(
      shrinkWrap: true,
      physics: const NeverScrollableScrollPhysics(),
      crossAxisCount: 2,
      mainAxisSpacing: 16,
      crossAxisSpacing: 16,
      childAspectRatio: 0.8,
      children: [
        _buildModuleCard(
          context,
          title: 'Ihram & Niat',
          desc: 'Materi dasar persiapan keberangkatan.',
          status: 'Selesai',
          isCompleted: true,
          isLocked: false,
          imagePath: 'assets/images/ihram.png',
        ),
        _buildModuleCard(
          context,
          title: "Thawaf & Sa'i",
          desc: "Tata cara mengelilingi Ka'bah dan lari kecil.",
          status: 'Selesai',
          isCompleted: true,
          isLocked: false,
          imagePath: 'assets/images/thawaf.png',
        ),
        _buildModuleCard(
          context,
          title: 'Wukuf di Arafah',
          desc: 'Puncak ibadah haji di Padang Arafah.',
          status: 'Sedang Dipelajari',
          isCompleted: false,
          isLocked: false,
          isInProgress: true,
          imagePath: 'assets/images/wukuf.png',
        ),
        _buildModuleCard(
          context,
          title: 'Mabit & Melontar Jumrah',
          desc: 'Selesaikan materi sebelumnya untuk membuka.',
          status: 'Terkunci',
          isCompleted: false,
          isLocked: true,
          imagePath: 'assets/images/jumrah.png',
        ),
      ],
    );
  }

  Widget _buildModuleCard(
    BuildContext context, {
    required String title,
    required String desc,
    required String status,
    required bool isCompleted,
    required bool isLocked,
    bool isInProgress = false,
    String? imagePath,
  }) {
    final borderColor = isInProgress ? AppTheme.primary : AppTheme.outlineVariant;
    final borderWidth = isInProgress ? 2.0 : 1.0;

    return Container(
      decoration: BoxDecoration(
        color: isLocked ? AppTheme.surfaceBackground : AppTheme.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: borderColor, width: borderWidth),
        boxShadow: isInProgress ? [BoxShadow(color: AppTheme.primary.withValues(alpha: 0.2), blurRadius: 8)] : [],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Image placeholder
          Expanded(
            flex: 3,
            child: Container(
              decoration: BoxDecoration(
                color: isLocked ? AppTheme.surfaceBackground : Colors.grey[200],
                borderRadius: const BorderRadius.vertical(top: Radius.circular(10)),
                image: imagePath != null
                    ? DecorationImage(
                        image: AssetImage(imagePath),
                        fit: BoxFit.cover,
                        colorFilter: isLocked ? const ColorFilter.mode(Colors.black54, BlendMode.darken) : null,
                      )
                    : null,
              ),
              child: Stack(
                fit: StackFit.expand,
                children: [
                  if (imagePath == null && !isLocked)
                    const Icon(Icons.image, size: 48, color: Colors.black12)
                  else if (isLocked)
                    const Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(Icons.lock, size: 36, color: Colors.white70),
                        SizedBox(height: 8),
                        Text('Terkunci', style: TextStyle(color: Colors.white70, fontSize: 12)),
                      ],
                    ),
                  
                  if (isCompleted)
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: const Color(0xFFD4EDDA),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: const Color(0xFF155724).withValues(alpha: 0.2)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: const [
                            Icon(Icons.check_circle, color: Color(0xFF155724), size: 12),
                            SizedBox(width: 4),
                            Text('Selesai', style: TextStyle(color: Color(0xFF155724), fontSize: 10, fontWeight: FontWeight.bold)),
                          ],
                        ),
                      ),
                    ),
                  if (isInProgress)
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryContainer,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: const [
                            Icon(Icons.pending, color: Colors.white, size: 12),
                            SizedBox(width: 4),
                            Text('Sedang Dipelajari', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold)),
                          ],
                        ),
                      ),
                    ),
                  if (isInProgress)
                    Center(
                      child: Container(
                        width: 40,
                        height: 40,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: Colors.white.withValues(alpha: 0.9),
                        ),
                        child: const Icon(Icons.play_arrow, color: AppTheme.primary),
                      ),
                    ),
                ],
              ),
            ),
          ),
          // Text content
          Expanded(
            flex: 2,
            child: Padding(
              padding: const EdgeInsets.all(12.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.titleSmall?.copyWith(
                      color: isLocked ? AppTheme.onSurfaceVariant : AppTheme.onSurface,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    desc,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: AppTheme.onSurfaceVariant,
                      fontSize: 12,
                      fontStyle: isLocked ? FontStyle.italic : FontStyle.normal,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildLearningStats(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.outlineVariant),
      ),
      child: Row(
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: const BoxDecoration(
              shape: BoxShape.circle,
              color: Color(0xFF00703F), // tertiary-container
            ),
            child: const Icon(Icons.military_tech, color: Color(0xFF94F0B3)), // on-tertiary-container
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Pencapaian Belajar',
                  style: Theme.of(context).textTheme.titleSmall?.copyWith(
                    color: AppTheme.onSurface,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                Text(
                  '2 dari 4 Modul Selesai',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                    color: AppTheme.onSurfaceVariant,
                  ),
                ),
              ],
            ),
          ),
          Text(
            'Detail Ibadah',
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
              color: AppTheme.primary,
            ),
          ),
        ],
      ),
    );
  }
}
