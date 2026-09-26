-- Migration: Vital gelang — kolom heart_rate & steps pada iot_devices
-- Created: 2026-09-26
--
-- Latar belakang:
--   Monitoring live hanya menampilkan baterai/lokasi. Gelang HajjCare-Link
--   juga mengirim detak jantung dan langkah harian; kolomnya belum ada
--   sehingga panel detail tidak dapat menampilkan vital jamaah.
-- Idempoten — kolom ditambahkan tanpa FK/RLS baru (policy iot_devices sudah
-- mencakup seluruh kolom baris).

ALTER TABLE public.iot_devices ADD COLUMN IF NOT EXISTS heart_rate INTEGER;
ALTER TABLE public.iot_devices ADD COLUMN IF NOT EXISTS steps INTEGER;
ALTER TABLE public.iot_devices ADD COLUMN IF NOT EXISTS vitals_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_iot_devices_vitals_at ON public.iot_devices(vitals_at);

COMMENT ON COLUMN public.iot_devices.heart_rate IS 'Detak jantung terakhir (bpm); NULL = perangkat tidak mengirim vital.';
COMMENT ON COLUMN public.iot_devices.steps IS 'Langkah harian terakhir sejak tengah malam (reset by device).';
COMMENT ON COLUMN public.iot_devices.vitals_at IS 'Waktu pembacaan vital terakhir (heart_rate/steps).';
