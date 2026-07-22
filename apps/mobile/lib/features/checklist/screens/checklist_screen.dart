import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/services/auth_service.dart';

class ChecklistScreen extends StatefulWidget {
  const ChecklistScreen({super.key});

  @override
  State<ChecklistScreen> createState() => _ChecklistScreenState();
}

class _ChecklistScreenState extends State<ChecklistScreen> {
  bool _isLoading = true;
  List<Map<String, dynamic>> _checklistItems = [];

  @override
  void initState() {
    super.initState();
    _fetchChecklist();
  }

  Future<void> _fetchChecklist() async {
    final token = await AuthService.getToken() ?? '';
    final liveData = await ApiClient.getChecklist(token);

    if (mounted) {
      setState(() {
        if (liveData.isNotEmpty) {
          _checklistItems = liveData.map((e) => Map<String, dynamic>.from(e)).toList();
        } else {
          // Default initial checklist items
          _checklistItems = [
            {'id': '1', 'title': 'Paspor RI', 'desc': 'Masa berlaku min. 6 bulan saat berangkat', 'status': 'selesai', 'category': 'Dokumen & Administrasi'},
            {'id': '2', 'title': 'Visa Haji 1447H', 'desc': 'Visa penerbitan resmi Kemenag & Syarikah', 'status': 'selesai', 'category': 'Dokumen & Administrasi'},
            {'id': '3', 'title': 'Pelunasan BIPIH', 'desc': 'Setoran lunas biaya haji akhir', 'status': 'proses', 'category': 'Dokumen & Administrasi'},
            {'id': '4', 'title': 'Vaksin Meningitis', 'desc': 'Buku Kuning Sertifikat Internasional', 'status': 'selesai', 'category': 'Kesehatan'},
            {'id': '5', 'title': 'Pemeriksaan Kesehatan', 'desc': 'Pemeriksaan Istithaah di Puskesmas', 'status': 'selesai', 'category': 'Kesehatan'},
            {'id': '6', 'title': 'Vaksin Polio & Influenza', 'desc': 'Perlindungan kesehatan tambahan', 'status': 'belum', 'category': 'Kesehatan'},
          ];
        }
        _isLoading = false;
      });
    }
  }

  Future<void> _toggleItem(int index) async {
    final item = _checklistItems[index];
    final currentStatus = item['status'];
    final newStatus = currentStatus == 'selesai' ? 'belum' : 'selesai';

    setState(() {
      _checklistItems[index]['status'] = newStatus;
    });

    final token = await AuthService.getToken() ?? '';
    if (item['id'] != null) {
      await ApiClient.updateChecklist(item['id'].toString(), newStatus, token);
    }
  }

  @override
  Widget build(BuildContext context) {
    final total = _checklistItems.length;
    final done = _checklistItems.where((i) => i['status'] == 'selesai').length;
    final progress = total > 0 ? (done / total) : 0.0;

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
                color: AppTheme.primaryContainer.withValues(alpha: 0.2),
                shape: BoxShape.circle,
                border: Border.all(color: AppTheme.primary.withValues(alpha: 0.1)),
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
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryContainer))
          : SingleChildScrollView(
              padding: const EdgeInsets.all(16.0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Checklist Persiapan Haji',
                    style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                          color: AppTheme.onSurface,
                          fontWeight: FontWeight.bold,
                        ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    'Kelengkapan dokumen, syarat kesehatan, dan perlengkapan jamaah.',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: AppTheme.onSurfaceVariant,
                        ),
                  ),
                  const SizedBox(height: 20),

                  // Progress Card
                  Container(
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: AppTheme.primaryContainer,
                      borderRadius: BorderRadius.circular(16),
                      boxShadow: [
                        BoxShadow(
                          color: AppTheme.primaryContainer.withValues(alpha: 0.3),
                          blurRadius: 10,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text(
                              'Progres Kelengkapan Syarat',
                              style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16),
                            ),
                            Text(
                              '${(progress * 100).toInt()}%',
                              style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 20),
                            ),
                          ],
                        ),
                        const SizedBox(height: 12),
                        ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: LinearProgressIndicator(
                            value: progress,
                            minHeight: 10,
                            backgroundColor: Colors.white.withValues(alpha: 0.3),
                            color: Colors.white,
                          ),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          '$done dari $total item telah diselesaikan',
                          style: TextStyle(color: Colors.white.withValues(alpha: 0.9), fontSize: 12),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),

                  // List items
                  ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: _checklistItems.length,
                    itemBuilder: (context, index) {
                      final item = _checklistItems[index];
                      final isDone = item['status'] == 'selesai';

                      return Card(
                        margin: const EdgeInsets.only(bottom: 12),
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                          side: BorderSide(
                            color: isDone ? Colors.green.withValues(alpha: 0.5) : AppTheme.outlineVariant,
                          ),
                        ),
                        child: CheckboxListTile(
                          value: isDone,
                          activeColor: AppTheme.primaryContainer,
                          onChanged: (_) => _toggleItem(index),
                          title: Text(
                            item['title'] ?? item['nama_item'] ?? 'Checklist Item',
                            style: TextStyle(
                              fontWeight: FontWeight.bold,
                              fontSize: 15,
                              decoration: isDone ? TextDecoration.lineThrough : TextDecoration.none,
                              color: isDone ? AppTheme.onSurfaceVariant : AppTheme.primary,
                            ),
                          ),
                          subtitle: Text(
                            item['desc'] ?? item['deskripsi'] ?? '',
                            style: TextStyle(
                              fontSize: 12,
                              color: isDone ? AppTheme.onSurfaceVariant.withValues(alpha: 0.6) : AppTheme.onSurfaceVariant,
                            ),
                          ),
                          secondary: Container(
                            padding: const EdgeInsets.all(8),
                            decoration: BoxDecoration(
                              color: isDone ? Colors.green[50] : AppTheme.surfaceContainer,
                              shape: BoxShape.circle,
                            ),
                            child: Icon(
                              isDone ? Icons.check_circle : Icons.pending_actions,
                              color: isDone ? Colors.green : AppTheme.primary,
                              size: 24,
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
