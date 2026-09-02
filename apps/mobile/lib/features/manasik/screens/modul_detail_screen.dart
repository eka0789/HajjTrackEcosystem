import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';

class ModulDetailScreen extends StatefulWidget {
  final String judul;
  final String deskripsi;

  const ModulDetailScreen({
    super.key,
    required this.judul,
    required this.deskripsi,
  });

  @override
  State<ModulDetailScreen> createState() => _ModulDetailScreenState();
}

class _ModulDetailScreenState extends State<ModulDetailScreen> {
  int _selectedQuizAnswer = -1;
  bool _quizSubmitted = false;
  bool _isCorrect = false;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: AppBar(
        title: Text(widget.judul),
        backgroundColor: AppTheme.surface,
        elevation: 0,
        foregroundColor: AppTheme.primary,
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Header Image Placeholder
            Container(
              width: double.infinity,
              height: 180,
              decoration: BoxDecoration(
                color: AppTheme.primaryContainer,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Stack(
                alignment: Alignment.center,
                children: [
                  const Icon(Icons.mosque, color: Colors.white, size: 80),
                  Positioned(
                    bottom: 12,
                    left: 16,
                    right: 16,
                    child: Text(
                      widget.judul,
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 20),

            // Panduan & Bacaan Doa
            const Text(
              'Panduan Rukun & Tata Cara',
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: AppTheme.primary),
            ),
            const SizedBox(height: 8),
            Text(
              widget.deskripsi,
              style: const TextStyle(fontSize: 14, color: AppTheme.onSurfaceVariant, height: 1.5),
            ),
            const SizedBox(height: 20),

            // Box Doa Arab & Latin
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppTheme.outlineVariant),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppTheme.primaryContainer.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.volume_up, color: AppTheme.primaryContainer),
                      ),
                      const SizedBox(width: 12),
                      const Text(
                        'Bacaan Doa Utama',
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 15, color: AppTheme.primary),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Labbaykallaahumma labbayk, labbayka laa syariika laka labbayk. Innal hamda wan ni\'mata laka wal mulk, laa syariika lak.',
                    textAlign: TextAlign.right,
                    style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primary),
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Artinya: "Aku penuhi panggilan-Mu ya Allah, aku penuhi panggilan-Mu. Aku penuhi panggilan-Mu, tiada sekutu bagi-Mu, aku penuhi panggilan-Mu. Sesungguhnya segala pujian, nikmat, dan kerajaan adalah milik-Mu."',
                    style: TextStyle(fontSize: 13, color: AppTheme.onSurfaceVariant, fontStyle: FontStyle.italic),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),

            // Kuis Evaluasi Pemahaman
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: AppTheme.primaryContainer.withValues(alpha: 0.5)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.quiz, color: AppTheme.primaryContainer),
                      SizedBox(width: 8),
                      Text(
                        'Kuis Evaluasi Modul',
                        style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: AppTheme.primary),
                      ),
                    ],
                  ),
                  const SizedBox(height: 12),
                  const Text(
                    'Pertanyaan: Berapa kalikah putaran yang wajib dilakukan saat mengelilingi Ka\'bah dalam ibadah Tawaf?',
                    style: TextStyle(fontSize: 14, fontWeight: FontWeight.bold, color: AppTheme.onSurface),
                  ),
                  const SizedBox(height: 12),

                  // Option 1
                  _buildQuizOption(0, '3 Kali Putaran'),
                  _buildQuizOption(1, '7 Kali Putaran (Jawaban Benar)'),
                  _buildQuizOption(2, '9 Kali Putaran'),

                  const SizedBox(height: 16),

                  if (_quizSubmitted)
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: _isCorrect ? Colors.green[50] : Colors.red[50],
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            _isCorrect ? Icons.check_circle : Icons.cancel,
                            color: _isCorrect ? Colors.green : Colors.red,
                          ),
                          const SizedBox(width: 8),
                          Expanded(
                            child: Text(
                              _isCorrect
                                  ? 'Selamat! Jawaban Anda Benar! (Skor: 100/100)'
                                  : 'Jawaban kurang tepat. Jawaban yang benar adalah 7 kali putaran.',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                                color: _isCorrect ? Colors.green[900] : Colors.red[900],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),

                  const SizedBox(height: 16),
                  SizedBox(
                    width: double.infinity,
                    height: 44,
                    child: ElevatedButton(
                      onPressed: _selectedQuizAnswer == -1
                          ? null
                          : () {
                              setState(() {
                                _quizSubmitted = true;
                                _isCorrect = (_selectedQuizAnswer == 1);
                              });
                            },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.primaryContainer,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                      ),
                      child: const Text('SUBMIT JAWABAN', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _buildQuizOption(int index, String text) {
    final isSelected = _selectedQuizAnswer == index;
    return GestureDetector(
      onTap: () {
        setState(() {
          _selectedQuizAnswer = index;
          _quizSubmitted = false;
        });
      },
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
        decoration: BoxDecoration(
          color: isSelected ? AppTheme.primaryContainer.withValues(alpha: 0.1) : AppTheme.surfaceContainer,
          borderRadius: BorderRadius.circular(10),
          border: Border.all(
            color: isSelected ? AppTheme.primaryContainer : AppTheme.outlineVariant,
            width: isSelected ? 1.5 : 1.0,
          ),
        ),
        child: Row(
          children: [
            Icon(
              isSelected ? Icons.radio_button_checked : Icons.radio_button_off,
              color: isSelected ? AppTheme.primaryContainer : AppTheme.onSurfaceVariant,
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                text,
                style: TextStyle(
                  fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                  color: isSelected ? AppTheme.primary : AppTheme.onSurface,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
