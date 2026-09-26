-- Migration: Repair drift kolom jamaah_profiles
-- Created: 2026-09-24
-- Purpose:
--   Produksi di-provision dari packages/database/schema.sql (versi lama) yang
--   tidak memiliki group_id / share_enabled / ble_device_id, sedangkan migrasi
--   resmi (20260627120000) dan aplikasi (web-admin Live Monitoring) expects
--   ketiganya. Tanpa ble_device_id, getLiveSnapshot() gagal dengan error:
--   "column jamaah_profiles.ble_device_id does not exist".
--
-- Idempotent: ADD COLUMN IF NOT EXISTS aman dijalankan berkali-kali.

ALTER TABLE public.jamaah_profiles ADD COLUMN IF NOT EXISTS group_id UUID;
ALTER TABLE public.jamaah_profiles ADD COLUMN IF NOT EXISTS share_enabled BOOLEAN DEFAULT true;
ALTER TABLE public.jamaah_profiles ADD COLUMN IF NOT EXISTS ble_device_id VARCHAR(64);

COMMENT ON COLUMN public.jamaah_profiles.ble_device_id IS
    'MAC/ID perangkat BLE gelang yang di-bind ke jamaah (fallback device_mac di Live Monitoring).';
