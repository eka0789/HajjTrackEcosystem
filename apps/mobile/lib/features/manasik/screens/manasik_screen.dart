import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/services/auth_service.dart';
import 'modul_detail_screen.dart';

class ManasikScreen extends StatefulWidget {
  const ManasikScreen({super.key});

  @override
  State<ManasikScreen> createState() => _ManasikScreenState();
}

class _ManasikScreenState extends State<ManasikScreen> {
  bool _isLoading = true;
  List<Map<String, dynamic>> _modules = [];

  @override
  void initState() {
    super.initState();
    _fetchModules();
  }

  Future<void> _fetchModules() async {
    final token = await AuthService.getToken() ?? '';
    final liveData = await ApiClient.getManasikModules(token);

    if (mounted) {
      setState(() {
        if (liveData.isNotEmpty) {
          _modules = liveData.map((e) => Map<String, dynamic>.from(e)).toList();
        } else if (ApiClient.enableDemoMode) {
          _modules = [
            {
              'id': 'mod-1',
              'judul': 'Ihram & Niat Haji/Umrah',
              'deskripsi': 'Panduan memakai pakaian ihram, larangan ihram, dan miqat.',
              'is_completed': true,
              'skor_quiz': 100,
            },
            {
              'id': 'mod-2',
              'judul': 'Tawaf di Ka\'bah',
              'deskripsi': 'Syarat sah tawaf, bacaan doa, dan putaran 1-7 di Mataf.',
              'is_completed': true,
              'skor_quiz': 90,
            },
            {
              'id': 'mod-3',
              'judul': 'Sa\'i Safa & Marwah',
              'deskripsi': 'Tata cara sa\'i 7 kali perjalanan dan doa di bukit Safa.',
              'is_completed': false,
              'skor_quiz': 0,
            },
            {
              'id': 'mod-4',
              'judul': 'Wukuf di Arafah',
              'deskripsi': 'Rukun haji paling utama pada tanggal 9 Dzulhijjah.',
              'is_completed': false,
              'skor_quiz': 0,
            },
            {
              'id': 'mod-5',
              'judul': 'Muzdalifah & Mina (Lempar Jumrah)',
              'deskripsi': 'Mabit di Muzdalifah, melontar jumrah Ula, Wusha, Aqabah.',
              'is_completed': false,
              'skor_quiz': 0,
            },
          ];
        } else {
          // Production: jangan tampilkan progres palsu saat gateway gagal.
          _modules = [];
        }
        _isLoading = false;
      });
    }
  }

  Future<void> _completeQuiz(int index) async {
    final mod = _modules[index];
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Quiz: ${mod['judul']}'),
        content: const Text('Apakah Anda ingin menyelesaikan kuis evaluasi modul manasik ini? (Skor: 100)'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Batal')),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryContainer),
            child: const Text('SELESAIKAN KUIS', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );

    if (confirm == true) {
      setState(() {
        _modules[index]['is_completed'] = true;
        _modules[index]['skor_quiz'] = 100;
      });

      final token = await AuthService.getToken() ?? '';
      final ok = await ApiClient.completeManasik(mod['id'].toString(), 100, token);

      if (!ok && mounted) {
        // Revert optimistic update — progres jangan diklaim tersimpan.
        setState(() {
          _modules[index]['is_completed'] = false;
          _modules[index]['skor_quiz'] = 0;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Gagal menyimpan progres. Periksa koneksi internet Anda.')),
        );
        return;
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Modul ${mod['judul']} Berhasil Diselesaikan! (Skor: 100)')),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final completedCount = _modules.where((m) => m['is_completed'] == true).length;
    final totalCount = _modules.length;

    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: AppBar(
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
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryContainer))
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Banner Header
                  Container(
                    width: double.infinity,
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
                            Icon(Icons.menu_book, color: Colors.white, size: 28),
                            SizedBox(width: 12),
                            Text(
                              'Panduan & Edukasi Manasik',
                              style: TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Progres Pembelajaran: $completedCount dari $totalCount Modul Diselesaikan',
                          style: TextStyle(color: Colors.white.withValues(alpha: 0.9), fontSize: 13),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  Text(
                    'Daftar Modul Ibadah Haji',
                    style: Theme.of(context).textTheme.titleLarge?.copyWith(
                          color: AppTheme.primary,
                          fontWeight: FontWeight.bold,
                        ),
                  ),
                  const SizedBox(height: 16),

                  if (_modules.isEmpty)
                    const Padding(
                      padding: EdgeInsets.symmetric(vertical: 48),
                      child: Center(
                        child: Text(
                          'Belum ada modul manasik.\nPeriksa koneksi internet Anda lalu coba lagi.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppTheme.onSurfaceVariant, fontSize: 13),
                        ),
                      ),
                    )
                  else
                    ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: _modules.length,
                    itemBuilder: (context, index) {
                      final mod = _modules[index];
                      final isCompleted = mod['is_completed'] == true;

                      return InkWell(
                        onTap: () {
                          Navigator.of(context).push(
                            MaterialPageRoute(
                              builder: (_) => ModulDetailScreen(
                                judul: mod['judul'] ?? 'Modul Manasik',
                                deskripsi: mod['deskripsi'] ?? '',
                              ),
                            ),
                          );
                        },
                        child: Card(
                          margin: const EdgeInsets.only(bottom: 12),
                          elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(14),
                          side: BorderSide(
                            color: isCompleted ? Colors.green.withValues(alpha: 0.5) : AppTheme.outlineVariant,
                          ),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    padding: const EdgeInsets.all(10),
                                    decoration: BoxDecoration(
                                      color: isCompleted ? Colors.green[50] : AppTheme.primaryContainer.withValues(alpha: 0.1),
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                    child: Icon(
                                      isCompleted ? Icons.check_circle : Icons.play_circle_fill,
                                      color: isCompleted ? Colors.green : AppTheme.primaryContainer,
                                    ),
                                  ),
                                  const SizedBox(width: 12),
                                  Expanded(
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          mod['judul'] ?? 'Modul Manasik',
                                          style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppTheme.primary),
                                        ),
                                        if (isCompleted)
                                          Text(
                                            'Selesai · Skor Quiz: ${mod['skor_quiz'] ?? 100}/100',
                                            style: const TextStyle(fontSize: 12, color: Colors.green, fontWeight: FontWeight.bold),
                                          ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 8),
                              Text(
                                mod['deskripsi'] ?? '',
                                style: const TextStyle(fontSize: 13, color: AppTheme.onSurfaceVariant),
                              ),
                              const SizedBox(height: 12),
                              Align(
                                alignment: Alignment.centerRight,
                                child: TextButton.icon(
                                  onPressed: () => _completeQuiz(index),
                                  icon: Icon(isCompleted ? Icons.replay : Icons.quiz, size: 18),
                                  label: Text(isCompleted ? 'Ulangi Kuis' : 'Ikuti Kuis Modul'),
                                  style: TextButton.styleFrom(
                                    foregroundColor: isCompleted ? AppTheme.primary : AppTheme.primaryContainer,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                  ),
                ],
              ),
            ),
    );
  }
}
