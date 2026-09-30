-- Migration: MAC BLE gelang fisik untuk Jamaah 1 & 2
-- Created: 2026-09-30
--
-- Gelang fisik yang sudah dibeli punya MAC BLE nyata:
--   Jamaah 1 (Ahmad Fauzi / jamaah1@hajjtrack.id) -> d8:fc:92:96:22:45
--   Jamaah 2 (Siti Aminah / jamaah2@hajjtrack.id) -> d8:fc:92:96:24:8f
--
-- Kenapa harus sama persis: iot-bridge mencocokkan telemetry/SOS gelang dengan
-- `.eq("device_mac", <device_id dari firmware>)` — exact match, CASE-SENSITIVE
-- (services/iot-bridge/event_handler.py _lookup_device). Panel Monitoring juga
-- jatuh ke jamaah_profiles.ble_device_id bila baris iot_devices tidak ditemukan
-- (apps/web-admin/src/app/actions/monitoring.ts). Pastikan firmware gelang
-- mengirim MAC dengan bentuk persis seperti di sini (huruf kecil, pemisah ":").
--
-- Idempoten & aman diulang:
--   * guard IS DISTINCT FROM → baris yang sudah benar tidak disentuh;
--   * guard NOT EXISTS → tidak menabrak UNIQUE(device_mac) bila baris lain
--     sudah memegang MAC tujuan (kasus itu dilewati, bukan menabrak);
--   * riwayat location_history lama tetap memakai device_id lama — kolomnya
--     text tanpa FK, dan panel riwayat me-lookup lewat jamaah_id (bukan
--     device_mac), jadi tampilan riwayat tetap utuh.
--
-- Bentuk lama yang dipetakan: `HTL-<md5>` (seed demo 20260926000006) atau
-- `AA:BB:CC:DD:EE:0x` (packages/database/seed.sql lama) -> MAC asli.

-- ============================================================================
-- A. Gelang Jamaah 1 — d8:fc:92:96:22:45
--    Di-anchoring lewat email akun demo, bukan device id, agar tidak
--    bergantung pada nilai HTL- yang deterministik tapi rapuh.
-- ============================================================================

UPDATE public.iot_devices d
   SET device_mac = 'd8:fc:92:96:22:45', updated_at = NOW()
  FROM public.jamaah_profiles jp
  JOIN public.users u ON u.id = jp.user_id
 WHERE u.email = 'jamaah1@hajjtrack.id'
   AND d.jamaah_id = jp.id
   AND d.device_mac IS DISTINCT FROM 'd8:fc:92:96:22:45'
   AND NOT EXISTS (SELECT 1 FROM public.iot_devices o
                    WHERE o.device_mac = 'd8:fc:92:96:22:45' AND o.id <> d.id);

UPDATE public.jamaah_profiles jp
   SET ble_device_id = 'd8:fc:92:96:22:45', updated_at = NOW()
  FROM public.users u
 WHERE u.id = jp.user_id
   AND u.email = 'jamaah1@hajjtrack.id'
   AND jp.ble_device_id IS DISTINCT FROM 'd8:fc:92:96:22:45';

-- ============================================================================
-- B. Gelang Jamaah 2 — d8:fc:92:96:24:8f
-- ============================================================================

UPDATE public.iot_devices d
   SET device_mac = 'd8:fc:92:96:24:8f', updated_at = NOW()
  FROM public.jamaah_profiles jp
  JOIN public.users u ON u.id = jp.user_id
 WHERE u.email = 'jamaah2@hajjtrack.id'
   AND d.jamaah_id = jp.id
   AND d.device_mac IS DISTINCT FROM 'd8:fc:92:96:24:8f'
   AND NOT EXISTS (SELECT 1 FROM public.iot_devices o
                    WHERE o.device_mac = 'd8:fc:92:96:24:8f' AND o.id <> d.id);

UPDATE public.jamaah_profiles jp
   SET ble_device_id = 'd8:fc:92:96:24:8f', updated_at = NOW()
  FROM public.users u
 WHERE u.id = jp.user_id
   AND u.email = 'jamaah2@hajjtrack.id'
   AND jp.ble_device_id IS DISTINCT FROM 'd8:fc:92:96:24:8f';

-- ============================================================================
-- C. Dataset seed lama (packages/database/seed.sql) — jamaah_id fixed UUID.
--    No-op di DB yang hanya berisi dataset demo; melindungi lingkungan dev
--    yang di-provision dari seed.sql.
-- ============================================================================

UPDATE public.iot_devices d
   SET device_mac = 'd8:fc:92:96:22:45', updated_at = NOW()
 WHERE d.jamaah_id = '22222222-2222-2222-2222-222222222221'
   AND d.device_mac IS DISTINCT FROM 'd8:fc:92:96:22:45'
   AND NOT EXISTS (SELECT 1 FROM public.iot_devices o
                    WHERE o.device_mac = 'd8:fc:92:96:22:45' AND o.id <> d.id);

UPDATE public.jamaah_profiles
   SET ble_device_id = 'd8:fc:92:96:22:45', updated_at = NOW()
 WHERE id = '22222222-2222-2222-2222-222222222221'
   AND ble_device_id IS DISTINCT FROM 'd8:fc:92:96:22:45';

UPDATE public.iot_devices d
   SET device_mac = 'd8:fc:92:96:24:8f', updated_at = NOW()
 WHERE d.jamaah_id = '22222222-2222-2222-2222-222222222222'
   AND d.device_mac IS DISTINCT FROM 'd8:fc:92:96:24:8f'
   AND NOT EXISTS (SELECT 1 FROM public.iot_devices o
                    WHERE o.device_mac = 'd8:fc:92:96:24:8f' AND o.id <> d.id);

UPDATE public.jamaah_profiles
   SET ble_device_id = 'd8:fc:92:96:24:8f', updated_at = NOW()
 WHERE id = '22222222-2222-2222-2222-222222222222'
   AND ble_device_id IS DISTINCT FROM 'd8:fc:92:96:24:8f';

-- ============================================================================
-- D. Verifikasi hasil
-- ============================================================================

DO $$
DECLARE
    m1 text; b1 text; m2 text; b2 text;
BEGIN
    SELECT d.device_mac, jp.ble_device_id INTO m1, b1
      FROM public.jamaah_profiles jp
      JOIN public.users u ON u.id = jp.user_id
      LEFT JOIN public.iot_devices d ON d.jamaah_id = jp.id
     WHERE u.email = 'jamaah1@hajjtrack.id'
     ORDER BY d.created_at LIMIT 1;
    SELECT d.device_mac, jp.ble_device_id INTO m2, b2
      FROM public.jamaah_profiles jp
      JOIN public.users u ON u.id = jp.user_id
      LEFT JOIN public.iot_devices d ON d.jamaah_id = jp.id
     WHERE u.email = 'jamaah2@hajjtrack.id'
     ORDER BY d.created_at LIMIT 1;
    RAISE NOTICE 'Jamaah 1: iot_devices.device_mac = %, ble_device_id = %', m1, b1;
    RAISE NOTICE 'Jamaah 2: iot_devices.device_mac = %, ble_device_id = %', m2, b2;
    IF m1 IS DISTINCT FROM 'd8:fc:92:96:22:45' OR m2 IS DISTINCT FROM 'd8:fc:92:96:24:8f' THEN
        RAISE WARNING 'Salah satu MAC belum terpasang — kemungkinan baris iot_devices untuk jamaah ini belum ada (jalankan seed 20260926000006 dulu) atau sudah dipegang baris lain.';
    END IF;
END $$;
