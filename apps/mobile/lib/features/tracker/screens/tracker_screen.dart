import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';

import '../../../../core/network/api_client.dart';
import '../../../../core/services/auth_service.dart';
import '../../../../core/services/background_location_service.dart';
import '../../../../core/services/device_info_service.dart';
import '../../../../core/services/location_service.dart';
import '../../../../core/theme/app_theme.dart';

class TrackerScreen extends StatefulWidget {
  const TrackerScreen({super.key});

  @override
  State<TrackerScreen> createState() => _TrackerScreenState();
}

class _TrackerScreenState extends State<TrackerScreen> {
  bool _isSendingPanic = false;
  bool _isLoadingLocation = true;
  bool _isTracking = false;
  String? _locationError;

  Position? _currentPosition;
  StreamSubscription<Position>? _locationSub;

  // Info dinamis dari device / akun
  String _userName = 'Jamaah Haji';
  String _deviceId = 'PHONE_...';
  int _batteryLevel = 100;
  DateTime? _lastFixTime;

  final MapController _mapController = MapController();
  bool _mapReady = false;

  // Lokasi default (Makkah) sebelum GPS fix pertama
  static const double _defaultLat = 21.4225;
  static const double _defaultLng = 39.8262;

  @override
  void initState() {
    super.initState();
    _loadIdentity();
    _initializeLocation();
    _checkTrackingStatus();
  }

  @override
  void dispose() {
    _locationSub?.cancel();
    _mapController.dispose();
    super.dispose();
  }

  /// Muat nama user, device id, dan level baterai awal
  Future<void> _loadIdentity() async {
    final name = await AuthService.getUserName();
    final deviceId = await DeviceInfoService.getDeviceId();
    final battery = await DeviceInfoService.getBatteryLevel();
    if (!mounted) return;
    setState(() {
      _userName = name ?? 'Jamaah Haji';
      _deviceId = deviceId;
      _batteryLevel = battery;
    });
  }

  Future<void> _initializeLocation() async {
    setState(() {
      _isLoadingLocation = true;
      _locationError = null;
    });

    try {
      // 1. Request permission (termasuk background)
      bool hasPermission = await LocationService.requestPermission();
      if (!hasPermission) {
        setState(() {
          _locationError = 'Izin lokasi diperlukan untuk tracking keamanan.';
          _isLoadingLocation = false;
        });
        return;
      }

      // 2. Ambil posisi pertama
      final Position? position = await LocationService.getCurrentLocation();
      if (position != null) {
        setState(() {
          _currentPosition = position;
          _lastFixTime = position.timestamp;
          _isLoadingLocation = false;
        });
        _recenterMap(position);
      } else {
        setState(() {
          _locationError = 'Tidak dapat memperoleh sinyal GPS. Pastikan lokasi device aktif.';
          _isLoadingLocation = false;
        });
      }

      // 3. Subscribe update lokasi berkelanjutan
      _locationSub?.cancel();
      _locationSub = LocationService.getLocationStream(distanceFilter: 5).listen(
        (Position position) {
          if (!mounted) return;
          setState(() {
            _currentPosition = position;
            _lastFixTime = position.timestamp;
          });
          _recenterMap(position);
          // Perbarui level baterai saat ada fix baru (ringan)
          _refreshBattery();
        },
        onError: (Object e) {
          debugPrint('TrackerScreen: stream error $e');
        },
      );
    } catch (e) {
      setState(() {
        _locationError = 'Error: $e';
        _isLoadingLocation = false;
      });
    }
  }

  void _recenterMap(Position position) {
    if (!mounted || !_mapReady) return;
    try {
      _mapController.move(
        LatLng(position.latitude, position.longitude),
        _mapController.camera.zoom < 15 ? 16 : _mapController.camera.zoom,
      );
    } catch (_) {
      // Map belum siap — abaikan, initialCenter sudah dipakai
    }
  }

  Future<void> _refreshBattery() async {
    final level = await DeviceInfoService.getBatteryLevel();
    if (mounted) setState(() => _batteryLevel = level);
  }

  Future<void> _checkTrackingStatus() async {
    final isTracking = await BackgroundLocationService.isTracking();
    if (mounted) setState(() => _isTracking = isTracking);
  }

  Future<void> _toggleTracking() async {
    if (_isTracking) {
      await BackgroundLocationService.stopTracking();
      if (!mounted) return;
      setState(() => _isTracking = false);
      _showSnack(
        'Tracking latar belakang dihentikan',
        color: AppTheme.onSurfaceVariant,
      );
    } else {
      final started = await BackgroundLocationService.startTracking();
      if (!mounted) return;
      if (started) {
        setState(() => _isTracking = true);
        _showSnack(
          'Tracking aktif 24/7 — lokasi Anda dipantau untuk keamanan',
          color: Colors.green[700],
        );
      } else {
        setState(() => _isTracking = false);
        _showSnack(
          'Tracking gagal dimulai. Izinkan lokasi dan notifikasi terlebih dahulu.',
          isError: true,
        );
      }
    }
  }

  void _showSnack(String message, {Color? color, bool isError = false}) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message),
        backgroundColor: color ?? (isError ? Colors.red : null),
        behavior: SnackBarBehavior.floating,
      ),
    );
  }

  Future<void> _handlePanicButton() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Row(
          children: [
            Icon(Icons.warning, color: Colors.red),
            SizedBox(width: 8),
            Text('Kirim SOS Panic Alert?'),
          ],
        ),
        content: const Text(
          'Sinyal darurat dan koordinat posisi Anda akan langsung dikirim ke Pusat Komando KBIH & Petugas Medis.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('BATAL'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
            child: const Text('KIRIM SOS NOW', style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );

    if (confirm != true || !mounted) return;

    setState(() => _isSendingPanic = true);

    // Identitas jamaah di-resolve SERVER-SIDE dari token, jadi jamaah_id dari
    // sesi bersifat best-effort dan boleh null — jangan pernah memblokir SOS.
    // getValidToken() melakukan session check + refresh token bila kedaluwarsa.
    final token = await ApiClient.getValidToken();
    final deviceId = await DeviceInfoService.getDeviceId();

    if (token == null) {
      if (mounted) setState(() => _isSendingPanic = false);
      _showSnack('Sesi berakhir. Silakan login ulang.', isError: true);
      return;
    }

    // Posisi terkini; fallback ke fresh fix. GPS hanya pelengkap — gagal
    // mendapat lokasi TIDAK memblokir SOS.
    final Position? position =
        _currentPosition ?? await LocationService.getCurrentLocation();

    if (position == null) {
      _showSnack(
        'Lokasi GPS tidak tersedia — SOS tetap dikirim tanpa koordinat.',
        color: Colors.orange[800],
      );
    }

    final success = await ApiClient.sendPanicAlert(
      deviceId: deviceId,
      lat: position?.latitude,
      lng: position?.longitude,
      token: token,
    );

    if (!mounted) return;
    setState(() => _isSendingPanic = false);

    _showSnack(
      success
          ? '🚨 Sinyal DARURAT Panic SOS terkirim ke Command Center!'
          : 'Gagal mengirim SOS. Periksa koneksi dan coba lagi.',
      color: success ? Colors.red[700] : Colors.orange[800],
    );
  }

  // ===========================================================================
  // BUILD
  // ===========================================================================

  @override
  Widget build(BuildContext context) {
    if (_isLoadingLocation) {
      return const Scaffold(
        backgroundColor: AppTheme.surfaceBackground,
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              CircularProgressIndicator(color: AppTheme.primaryContainer),
              SizedBox(height: 16),
              Text('Memperoleh sinyal GPS...'),
            ],
          ),
        ),
      );
    }

    if (_locationError != null) {
      return _buildLocationError();
    }

    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: _buildAppBar(),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Banner Visual Family & IoT Gateway
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              margin: const EdgeInsets.only(bottom: 12),
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [AppTheme.primary, AppTheme.primaryContainer],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16),
                boxShadow: [
                  BoxShadow(
                    color: AppTheme.primary.withValues(alpha: 0.2),
                    blurRadius: 10,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: Row(
                children: [
                  Container(
                    width: 50,
                    height: 50,
                    decoration: BoxDecoration(
                      color: Colors.white,
                      shape: BoxShape.circle,
                      border: Border.all(color: Colors.white.withValues(alpha: 0.3), width: 2),
                    ),
                    child: ClipOval(
                      child: Image.asset(
                        'assets/images/wearable_device.png',
                        fit: BoxFit.cover,
                        errorBuilder: (ctx, err, stack) => const Icon(Icons.watch, color: AppTheme.primary),
                      ),
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                              decoration: BoxDecoration(
                                color: AppTheme.secondaryContainer,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              child: const Text(
                                'BLE GATEWAY ACTIVE',
                                style: TextStyle(
                                  fontSize: 8,
                                  fontWeight: FontWeight.w900,
                                  color: Color(0xFF6F5100),
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        const Text(
                          'Pelacakan Real-Time Terhubung',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 14,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        Text(
                          'Keluarga di Indonesia dapat memantau rute perjalanan Anda',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.85),
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            _buildTrackingStatusBar(),
            const SizedBox(height: 12),
            _buildPanicAlertBanner(context),
            const SizedBox(height: 16),
            _buildProfileAndMapCard(context),
            const SizedBox(height: 20),
            _buildTelemetryCardsSection(context),
            const SizedBox(height: 24),
            _buildLiveLinkBox(context),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  Widget _buildLocationError() {
    return Scaffold(
      backgroundColor: AppTheme.surfaceBackground,
      appBar: _buildAppBar(),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.location_off, size: 64, color: Colors.red),
              const SizedBox(height: 16),
              Text(_locationError!, textAlign: TextAlign.center),
              const SizedBox(height: 16),
              ElevatedButton.icon(
                onPressed: _initializeLocation,
                icon: const Icon(Icons.refresh),
                label: const Text('Coba Lagi'),
              ),
              TextButton(
                onPressed: LocationService.openLocationSettings,
                child: const Text('Buka Pengaturan Lokasi'),
              ),
            ],
          ),
        ),
      ),
    );
  }

  PreferredSizeWidget _buildAppBar() {
    return AppBar(
      backgroundColor: AppTheme.surface,
      elevation: 0,
      centerTitle: false,
      title: const Row(
        children: [
          Text(
            'Pelacak Lokasi',
            style: TextStyle(
              color: AppTheme.primary,
              fontWeight: FontWeight.bold,
              fontSize: 20,
            ),
          ),
        ],
      ),
      actions: [
        // Tombol mulai/hentikan background tracking
        IconButton(
          tooltip: _isTracking ? 'Hentikan Tracking' : 'Mulai Tracking 24/7',
          icon: Icon(
            _isTracking ? Icons.radar : Icons.radar_outlined,
            color: _isTracking ? Colors.green : AppTheme.primary,
          ),
          onPressed: _toggleTracking,
        ),
        IconButton(
          tooltip: 'Perbarui lokasi',
          icon: const Icon(Icons.my_location, color: AppTheme.primaryContainer),
          onPressed: _initializeLocation,
        ),
        const SizedBox(width: 4),
      ],
    );
  }

  /// Status bar: menampilkan state background tracking & GPS fix
  Widget _buildTrackingStatusBar() {
    final hasFix = _currentPosition != null;
    final Color color =
        _isTracking ? Colors.green[700]! : AppTheme.onSurfaceVariant;

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: color.withValues(alpha: 0.3)),
      ),
      child: Row(
        children: [
          Icon(
            _isTracking ? Icons.donut_large : Icons.donut_small,
            color: color,
            size: 18,
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              _isTracking
                  ? 'Tracking latar belakang AKTIF · lokasi dikirim berkala'
                  : 'Tracking latar belakang NONAKTIF · tekan radar untuk aktifkan',
              style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w600),
            ),
          ),
          const SizedBox(width: 8),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
            decoration: BoxDecoration(
              color: hasFix ? Colors.green : Colors.orange,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Text(
              hasFix ? 'GPS FIX' : 'MENCARI...',
              style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.bold),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildPanicAlertBanner(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.red[50],
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.red[200]!),
      ),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(12),
            decoration: const BoxDecoration(
              color: Colors.red,
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.sos, color: Colors.white, size: 28),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Tombol Bantuan Darurat (SOS)',
                  style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16, color: Colors.red),
                ),
                const SizedBox(height: 2),
                Text(
                  'Tekan jika Anda terpisah dari rombongan atau butuh medis',
                  style: TextStyle(fontSize: 12, color: Colors.red[900]),
                ),
              ],
            ),
          ),
          ElevatedButton(
            onPressed: _isSendingPanic ? null : _handlePanicButton,
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.red,
              foregroundColor: Colors.white,
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            ),
            child: _isSendingPanic
                ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2))
                : const Text('PANIC SOS', style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ],
      ),
    );
  }

  Widget _buildProfileAndMapCard(BuildContext context) {
    final displayLat = _currentPosition?.latitude ?? _defaultLat;
    final displayLng = _currentPosition?.longitude ?? _defaultLng;
    final initials = _getInitials(_userName);

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.outlineVariant.withValues(alpha: 0.5)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: const BoxDecoration(
                    color: AppTheme.primaryContainer,
                    shape: BoxShape.circle,
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    initials,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 18,
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _userName,
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              color: AppTheme.onSurface,
                              fontWeight: FontWeight.bold,
                            ),
                      ),
                      const SizedBox(height: 4),
                      Row(
                        children: [
                          Container(
                            width: 8,
                            height: 8,
                            decoration: BoxDecoration(
                              color: _isTracking ? Colors.green : AppTheme.onSurfaceVariant,
                              shape: BoxShape.circle,
                            ),
                          ),
                          const SizedBox(width: 6),
                          Flexible(
                            child: Text(
                              _isTracking
                                  ? 'Tracking Aktif · $_batteryLevel% baterai'
                                  : 'Tracking Nonaktif · $_batteryLevel% baterai',
                              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                                    color: AppTheme.onSurfaceVariant,
                                  ),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 2),
                      Text(
                        _deviceId.length > 28 ? '${_deviceId.substring(0, 28)}…' : _deviceId,
                        style: const TextStyle(fontSize: 10, color: AppTheme.onSurfaceVariant),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1, thickness: 1),
          SizedBox(
            height: 250,
            width: double.infinity,
            child: Stack(
              children: [
                FlutterMap(
                  mapController: _mapController,
                  options: MapOptions(
                    initialCenter: LatLng(displayLat, displayLng),
                    initialZoom: 16.0,
                    onMapReady: () {
                      _mapReady = true;
                      // Jika posisi sudah ada sebelum map built, langsung pindah
                      final pos = _currentPosition;
                      if (pos != null) {
                        _mapController.move(
                          LatLng(pos.latitude, pos.longitude),
                          _mapController.camera.zoom < 15 ? 16 : _mapController.camera.zoom,
                        );
                      }
                    },
                  ),
                  children: [
                    TileLayer(
                      urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                      userAgentPackageName: 'com.hajjtrack.mobile',
                    ),
                    MarkerLayer(
                      markers: [
                        Marker(
                          point: LatLng(displayLat, displayLng),
                          width: 40,
                          height: 40,
                          child: Container(
                            decoration: BoxDecoration(
                              color: AppTheme.primaryContainer,
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 3),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withValues(alpha: 0.2),
                                  blurRadius: 8,
                                  offset: const Offset(0, 2),
                                ),
                              ],
                            ),
                            child: const Icon(Icons.person, color: Colors.white, size: 24),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
                Positioned(
                  bottom: 16,
                  left: 16,
                  right: 16,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                    decoration: BoxDecoration(
                      color: Colors.white.withValues(alpha: 0.92),
                      borderRadius: const BorderRadius.all(Radius.circular(12)),
                      border: Border.all(color: AppTheme.outlineVariant.withValues(alpha: 0.5)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.location_on, color: AppTheme.primary),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${displayLat.toStringAsFixed(5)}, ${displayLng.toStringAsFixed(5)}',
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: AppTheme.onSurface),
                              ),
                              Text(
                                _lastFixTime != null
                                    ? 'Fix terakhir: ${_formatTime(_lastFixTime!)}'
                                    : 'Menunggu fix GPS…',
                                style: const TextStyle(color: AppTheme.onSurfaceVariant, fontSize: 10),
                              ),
                            ],
                          ),
                        ),
                        if (_currentPosition != null) ...[
                          Text(
                            '±${_currentPosition!.accuracy.toStringAsFixed(0)} m',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: AppTheme.primaryContainer,
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildTelemetryCardsSection(BuildContext context) {
    final String accuracyText =
        _currentPosition != null ? '±${_currentPosition!.accuracy.toStringAsFixed(0)} m' : '—';
    final String accuracyDesc = _currentPosition != null
        ? LocationService.getAccuracyDescription(_currentPosition!)
        : 'Menunggu fix';
    final String speedText = _currentPosition != null && _currentPosition!.speed >= 0
        ? '${(_currentPosition!.speed * 3.6).toStringAsFixed(1)} km/j'
        : '—';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Status Perangkat & Sinyal',
          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                color: AppTheme.onSurface,
                fontWeight: FontWeight.bold,
              ),
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            // Card 1: Akurasi GPS
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: _cardDecoration(),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.orange[50],
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Icon(Icons.gps_fixed, color: Colors.orange, size: 22),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: Colors.green[50],
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            accuracyDesc,
                            style: const TextStyle(color: Colors.green, fontSize: 11, fontWeight: FontWeight.bold),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    const Text('Akurasi GPS', style: TextStyle(fontSize: 12, color: AppTheme.onSurfaceVariant)),
                    const SizedBox(height: 2),
                    Text(
                      accuracyText,
                      style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppTheme.primary),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 12),
            // Card 2: Baterai HP
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: _cardDecoration(),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: Colors.green[50],
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: const Icon(Icons.battery_charging_full, color: Colors.green, size: 22),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppTheme.primaryContainer.withValues(alpha: 0.1),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: Text(
                            _batteryLevel < 20 ? 'Rendah' : 'Normal',
                            style: TextStyle(
                              color: _batteryLevel < 20 ? Colors.red : AppTheme.primaryContainer,
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 12),
                    const Text('Baterai Perangkat', style: TextStyle(fontSize: 12, color: AppTheme.onSurfaceVariant)),
                    const SizedBox(height: 2),
                    Text(
                      '$_batteryLevel %',
                      style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppTheme.primary),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            // Card 3: Kecepatan
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: _cardDecoration(),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: Colors.blue[50],
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(Icons.speed, color: Colors.blue, size: 22),
                    ),
                    const SizedBox(height: 12),
                    const Text('Kecepatan', style: TextStyle(fontSize: 12, color: AppTheme.onSurfaceVariant)),
                    const SizedBox(height: 2),
                    Text(
                      speedText,
                      style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppTheme.primary),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(width: 12),
            // Card 4: Status Tracking
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(16),
                decoration: _cardDecoration(),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: (_isTracking ? Colors.green : Colors.grey)[50]!,
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(
                        _isTracking ? Icons.radar : Icons.radar_outlined,
                        color: _isTracking ? Colors.green : Colors.grey,
                        size: 22,
                      ),
                    ),
                    const SizedBox(height: 12),
                    const Text('Background Tracking', style: TextStyle(fontSize: 12, color: AppTheme.onSurfaceVariant)),
                    const SizedBox(height: 2),
                    Text(
                      _isTracking ? 'AKTIF' : 'NONAKTIF',
                      style: TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                        color: _isTracking ? Colors.green[700] : AppTheme.onSurfaceVariant,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ],
    );
  }

  BoxDecoration _cardDecoration() {
    return BoxDecoration(
      color: Colors.white,
      borderRadius: BorderRadius.circular(16),
      border: Border.all(color: AppTheme.outlineVariant.withValues(alpha: 0.5)),
      boxShadow: [
        BoxShadow(
          color: Colors.black.withValues(alpha: 0.02),
          blurRadius: 8,
          offset: const Offset(0, 2),
        ),
      ],
    );
  }

  Widget _buildLiveLinkBox(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.primaryContainer,
        borderRadius: BorderRadius.circular(12),
      ),
      child: Row(
        children: [
          const Icon(Icons.share, color: Colors.white),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'LINK PELACAKAN KELUARGA LIVE',
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.8),
                    fontWeight: FontWeight.bold,
                    fontSize: 11,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'hajjtrack.id/live/JTG-14-8821',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.bold,
                    fontSize: 14,
                  ),
                ),
              ],
            ),
          ),
          IconButton(
            icon: const Icon(Icons.content_copy, color: Colors.white),
            onPressed: () {
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(content: Text('Link pelacakan berhasil disalin!')),
              );
            },
          ),
        ],
      ),
    );
  }

  // ===========================================================================
  // HELPERS
  // ===========================================================================

  String _getInitials(String fullName) {
    final parts = fullName.trim().split(RegExp(r'\s+'));
    if (parts.isEmpty || parts.first.isEmpty) return 'JH';
    if (parts.length == 1) {
      return parts.first.substring(0, 1).toUpperCase();
    }
    return (parts.first.substring(0, 1) + parts.last.substring(0, 1)).toUpperCase();
  }

  String _formatTime(DateTime time) {
    final local = time.toLocal();
    final h = local.hour.toString().padLeft(2, '0');
    final m = local.minute.toString().padLeft(2, '0');
    final s = local.second.toString().padLeft(2, '0');
    return '$h:$m:$s';
  }
}
