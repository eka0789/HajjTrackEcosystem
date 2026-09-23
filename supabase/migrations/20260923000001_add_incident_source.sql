-- ==============================================================================
-- PEMISAHAN SOS: kolom `source` pada tabel incidents
--
-- Tombol SOS APLIKASI MOBILE dan tombol SOS GELANG (wearable) adalah dua
-- jalur terpisah. Kolom ini mencatat sumber tiap insiden secara eksplisit
-- sehingga Command Center bisa memfilter/membedakan keduanya secara andal
-- (sebelumnya pembeda hanya teks `deskripsi` yang bisa dikirim bebas oleh
-- klien) dan state `iot_devices.is_panic` hanya boleh di-reset oleh insiden
-- wearable.
--
--   source = 'mobile'   → SOS tombol aplikasi (masuk lewat api-gateway)
--   source = 'wearable' → SOS tombol gelang   (masuk lewat iot-bridge)
--   source = NULL       → baris lama / bukan insiden SOS
-- ==============================================================================

ALTER TABLE public.incidents ADD COLUMN IF NOT EXISTS source VARCHAR(20);

-- Backfill baris lama: kenali insiden SOS gelang dari teks deskripsinya.
UPDATE public.incidents
   SET source = 'wearable'
 WHERE source IS NULL
   AND jenis = 'panic'
   AND lower(COALESCE(deskripsi, '')) LIKE '%gelang%';

ALTER TABLE public.incidents
   DROP CONSTRAINT IF EXISTS incidents_source_check;

ALTER TABLE public.incidents
   ADD CONSTRAINT incidents_source_check
   CHECK (source IS NULL OR source IN ('mobile', 'wearable'));

CREATE INDEX IF NOT EXISTS idx_incidents_source ON public.incidents (source);

COMMENT ON COLUMN public.incidents.source IS
    'Sumber pelaporan: mobile = tombol SOS aplikasi, wearable = tombol SOS gelang, NULL = baris lama/bukan SOS.';
