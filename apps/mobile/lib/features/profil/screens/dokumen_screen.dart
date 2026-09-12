import 'package:flutter/material.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/network/api_client.dart';
import '../../../../core/services/auth_service.dart';

class DokumenScreen extends StatefulWidget {
  const DokumenScreen({super.key});

  @override
  State<DokumenScreen> createState() => _DokumenScreenState();
}

class _DokumenScreenState extends State<DokumenScreen> {
  bool _isLoading = true;
  List<dynamic> _documents = [];

  @override
  void initState() {
    super.initState();
    _loadDocuments();
  }

  Future<void> _loadDocuments() async {
    final token = await AuthService.getToken() ?? '';
    final docs = await ApiClient.getDocuments(token);

    if (mounted) {
      setState(() {
        if (docs.isNotEmpty) {
          _documents = docs;
        } else if (ApiClient.enableDemoMode) {
          _documents = [
            {
              'nama_dokumen': 'Paspor RI',
              'jenis_dokumen': 'Identitas Utama',
              'file_url': 'https://example.com/paspor.pdf',
              'expiry_date': '2029-08-15',
            },
            {
              'nama_dokumen': 'Visa Haji 1447H / 2026M',
              'jenis_dokumen': 'Dokumen Perjalanan',
              'file_url': 'https://example.com/visa.pdf',
              'expiry_date': '2026-07-30',
            },
            {
              'nama_dokumen': 'Sertifikat Vaksin Meningitis & COVID-19',
              'jenis_dokumen': 'Kesehatan',
              'file_url': 'https://example.com/vaksin.pdf',
              'expiry_date': '2027-05-10',
            },
            {
              'nama_dokumen': 'Asuransi Perjalanan Kemenag',
              'jenis_dokumen': 'Perlindungan',
              'file_url': 'https://example.com/asuransi.pdf',
              'expiry_date': '2026-08-01',
            },
          ];
        } else {
          // Production: jangan tampilkan dokumen palsu saat gateway gagal.
          _documents = [];
        }
        _isLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: AppBar(
        title: const Text('Dokumen Perjalanan Haji'),
        backgroundColor: AppTheme.surface,
        elevation: 0,
        foregroundColor: AppTheme.primary,
      ),
      body: _isLoading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primaryContainer))
          : _documents.isEmpty
              ? const Center(
                  child: Text(
                    'Belum ada dokumen.\nPeriksa koneksi internet Anda lalu coba lagi.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: AppTheme.onSurfaceVariant, fontSize: 13),
                  ),
                )
              : ListView.builder(
              padding: const EdgeInsets.all(16),
              itemCount: _documents.length,
              itemBuilder: (context, index) {
                final doc = _documents[index];
                return Card(
                  margin: const EdgeInsets.only(bottom: 12),
                  elevation: 0,
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12),
                    side: const BorderSide(color: AppTheme.outlineVariant),
                  ),
                  child: ListTile(
                    contentPadding: const EdgeInsets.all(16),
                    leading: Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppTheme.primaryContainer.withValues(alpha: 0.1),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(Icons.description, color: AppTheme.primaryContainer),
                    ),
                    title: Text(
                      doc['nama_dokumen'] ?? 'Dokumen',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: AppTheme.primary),
                    ),
                    subtitle: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 4),
                        Text('Jenis: ${doc['jenis_dokumen'] ?? 'Umum'}', style: const TextStyle(fontSize: 12)),
                        if (doc['expiry_date'] != null)
                          Text('Berlaku s/d: ${doc['expiry_date']}', style: const TextStyle(fontSize: 11, color: AppTheme.onSurfaceVariant)),
                      ],
                    ),
                    trailing: IconButton(
                      icon: const Icon(Icons.visibility, color: AppTheme.primary),
                      onPressed: () {
                        ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('Membuka ${doc['nama_dokumen']}...')),
                        );
                      },
                    ),
                  ),
                );
              },
            ),
    );
  }
}
