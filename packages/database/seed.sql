-- ==========================================
-- HajjTrack Ecosystem - Dummy Data Seeder
-- ==========================================

-- Pastikan Supabase UUID OSSP aktif sebelum menjalankan script
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Insert Dummy KBIH (Tenant)
INSERT INTO tenants (id, nama, slug, jenis, is_verified) 
VALUES 
  ('11111111-1111-1111-1111-111111111111', 'KBIH Al-Hidayah', 'kbih-al-hidayah', 'kbih', true)
ON CONFLICT (slug) DO NOTHING;

-- 2. Insert Dummy Auth User (Opsional jika Anda belum buat di Supabase Auth Dashboard)
-- Catatan: Biasanya Anda mendaftar via aplikasi (email/password). 
-- Jika Anda sudah punya user_id dari Supabase Auth, ganti UUID di bawah dengan milik Anda.
-- (Bagian ini dilewati secara default, cukup pakai yang di-create dari aplikasi)

-- 3. Insert Dummy Jamaah
INSERT INTO jamaah_profiles (id, tenant_id, nik, nomor_porsi, tahun_estimasi, provinsi, tanggal_lahir, status_perjalanan)
VALUES 
  ('22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', '3201011234560001', '11005234', 2026, 'Jawa Barat', '1960-05-12', 'dalam_perjalanan'),
  ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', '3201011234560002', '11005235', 2026, 'Jawa Barat', '1955-08-21', 'dalam_perjalanan'),
  ('22222222-2222-2222-2222-222222222223', '11111111-1111-1111-1111-111111111111', '3201011234560003', '11005236', 2026, 'DKI Jakarta', '1980-01-10', 'siap_berangkat')
ON CONFLICT (nik) DO NOTHING;

-- 4. Insert Dummy IoT Devices
-- device_mac = MAC BLE gelang fisik (jamaah 1 & 2), huruf kecil; harus sama
-- persis dengan device_id yang dikirim firmware lewat MQTT/HTTP (exact match).
INSERT INTO iot_devices (id, device_mac, jamaah_id, tenant_id, battery_level, last_location_name, status)
VALUES
  ('33333333-3333-3333-3333-333333333331', 'd8:fc:92:96:22:45', '22222222-2222-2222-2222-222222222221', '11111111-1111-1111-1111-111111111111', 85, 'Masjidil Haram', 'aktif'),
  ('33333333-3333-3333-3333-333333333332', 'd8:fc:92:96:24:8f', '22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 15, 'Mina', 'aktif')
ON CONFLICT (device_mac) DO NOTHING;

-- Sinkronkan ble_device_id (fallback monitoring bila baris iot_devices tak ada)
UPDATE jamaah_profiles SET ble_device_id = 'd8:fc:92:96:22:45'
 WHERE id = '22222222-2222-2222-2222-222222222221';
UPDATE jamaah_profiles SET ble_device_id = 'd8:fc:92:96:24:8f'
 WHERE id = '22222222-2222-2222-2222-222222222222';

-- 5. Insert Dummy Incident (Panic Button Simulation)
INSERT INTO incidents (id, jamaah_id, tenant_id, jenis, status, deskripsi, lokasi_nama, lokasi_lat, lokasi_lng)
VALUES
  ('44444444-4444-4444-4444-444444444441', '22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'panic', 'open', 'Jamaah menekan tombol darurat gelang', 'Mina (Jamarat)', 21.413333, 39.873333)
ON CONFLICT (id) DO NOTHING;
