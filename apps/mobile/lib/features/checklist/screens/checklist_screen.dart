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
  String _selectedCategory = 'Semua';
  List<Map<String, dynamic>> _checklistItems = [];

  final List<String> _categories = ['Semua', 'Dokumen & Administrasi', 'Kesehatan', 'Perlengkapan'];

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
          _checklistItems = liveData.map((e) {
            final row = Map<String, dynamic>.from(e);
            // Baris live: detail item ada di relasi nested checklist_items —
            // flat-kan agar UI dan filter kategori tetap bekerja.
            final nested = row['checklist_items'];
            if (nested is Map) {
              row['title'] = nested['nama_item'] ?? row['title'];
              row['desc'] = nested['deskripsi'] ?? row['desc'];
              row['category'] = nested['kategori'] ?? row['category'];
            }
            return row;
          }).toList();
        } else if (ApiClient.enableDemoMode) {
          _checklistItems = [
            {'id': '1', 'title': 'Paspor RI', 'desc': 'Masa berlaku min. 6 bulan saat berangkat', 'status': 'selesai', 'category': 'Dokumen & Administrasi'},
            {'id': '2', 'title': 'Visa Haji 1447H', 'desc': 'Visa penerbitan resmi Kemenag & Syarikah', 'status': 'selesai', 'category': 'Dokumen & Administrasi'},
            {'id': '3', 'title': 'Pelunasan BIPIH', 'desc': 'Setoran lunas biaya haji akhir', 'status': 'proses', 'category': 'Dokumen & Administrasi'},
            {'id': '4', 'title': 'Vaksin Meningitis', 'desc': 'Buku Kuning Sertifikat Internasional', 'status': 'selesai', 'category': 'Kesehatan'},
            {'id': '5', 'title': 'Pemeriksaan Kesehatan', 'desc': 'Pemeriksaan Istithaah di Puskesmas', 'status': 'selesai', 'category': 'Kesehatan'},
            {'id': '6', 'title': 'Vaksin Polio & Influenza', 'desc': 'Perlindungan kesehatan tambahan', 'status': 'belum', 'category': 'Kesehatan'},
            {'id': '7', 'title': 'Kain Ihram 2 Set', 'desc': 'Pakaian ihram tanpa jahitan bagi pria', 'status': 'belum', 'category': 'Perlengkapan'},
            {'id': '8', 'title': 'Obat-obatan Pribadi', 'desc': 'Vitamin, suplemen, obat rutin dokter', 'status': 'selesai', 'category': 'Perlengkapan'},
          ];
        } else {
          // Production: jangan tampilkan data palsu saat gateway gagal.
          _checklistItems = [];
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
    // Baris live dari backend: {id: <row id>, item_id: <checklist item id>, ...}.
    // Backend PATCH difilter berdasarkan item_id — baris demo memakai id lokal.
    final patchId = (item['item_id'] ?? item['id'])?.toString();
    if (patchId != null) {
      final ok = await ApiClient.updateChecklist(patchId, newStatus.toString(), token);
      if (!ok && mounted) {
        // Revert optimistic update — jangan biarkan UI mengklaim tersimpan.
        setState(() {
          _checklistItems[index]['status'] = currentStatus;
        });
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Gagal menyimpan. Periksa koneksi internet Anda.')),
        );
      }
    }
  }

  void _showAddItemDialog() {
    final titleController = TextEditingController();
    final descController = TextEditingController();
    String category = 'Perlengkapan';

    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Tambah Checklist Pribadi'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: titleController,
              decoration: const InputDecoration(labelText: 'Nama Item (Misal: Obat Tetes Mata)'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: descController,
              decoration: const InputDecoration(labelText: 'Catatan Singkat'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Batal')),
          ElevatedButton(
            onPressed: () {
              final title = titleController.text.trim();
              if (title.isNotEmpty) {
                setState(() {
                  _checklistItems.add({
                    'id': DateTime.now().millisecondsSinceEpoch.toString(),
                    'title': title,
                    'desc': descController.text.trim().isEmpty ? 'Catatan pribadi' : descController.text.trim(),
                    'status': 'belum',
                    'category': category,
                  });
                });
                Navigator.pop(ctx);
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Item checklist berhasil ditambahkan!')),
                );
              }
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.primaryContainer),
            child: const Text('TAMBAH', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final filteredItems = _selectedCategory == 'Semua'
        ? _checklistItems
        : _checklistItems.where((i) => (i['category'] ?? 'Dokumen & Administrasi') == _selectedCategory).toList();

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
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showAddItemDialog,
        backgroundColor: AppTheme.primaryContainer,
        icon: const Icon(Icons.add, color: Colors.white),
        label: const Text('Tambah Item', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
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
                  const SizedBox(height: 20),

                  // Category Filter Chips
                  SizedBox(
                    height: 40,
                    child: ListView.builder(
                      scrollDirection: Axis.horizontal,
                      itemCount: _categories.length,
                      itemBuilder: (context, index) {
                        final cat = _categories[index];
                        final isSelected = _selectedCategory == cat;
                        return Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            label: Text(cat),
                            selected: isSelected,
                            selectedColor: AppTheme.primaryContainer,
                            labelStyle: TextStyle(
                              color: isSelected ? Colors.white : AppTheme.onSurface,
                              fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                              fontSize: 12,
                            ),
                            onSelected: (selected) {
                              if (selected) {
                                setState(() {
                                  _selectedCategory = cat;
                                });
                              }
                            },
                          ),
                        );
                      },
                    ),
                  ),
                  const SizedBox(height: 16),

                  // List items
                  if (filteredItems.isEmpty)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 48),
                      child: Center(
                        child: Text(
                          'Belum ada item checklist.\nPeriksa koneksi internet Anda lalu coba lagi.',
                          textAlign: TextAlign.center,
                          style: TextStyle(color: AppTheme.onSurfaceVariant, fontSize: 13),
                        ),
                      ),
                    )
                  else
                    ListView.builder(
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    itemCount: filteredItems.length,
                    itemBuilder: (context, index) {
                      final item = filteredItems[index];
                      final isDone = item['status'] == 'selesai';
                      final originalIndex = _checklistItems.indexOf(item);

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
                          onChanged: (_) => _toggleItem(originalIndex != -1 ? originalIndex : index),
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
                  const SizedBox(height: 64),
                ],
              ),
            ),
    );
  }
}
