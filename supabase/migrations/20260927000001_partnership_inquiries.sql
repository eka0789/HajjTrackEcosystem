-- Migration: Tabel inquiry kemitraan (form kontak publik)
-- Dibuat: 2026-09-27
--
-- Latar belakang:
--   CTA publik "Hubungi Tim Kemitraan" sebelumnya hanya mengarah ke halaman login.
--   Form kontak publik kini menyimpan inquiry ke tabel ini (insert-only untuk anon,
--   dengan batas panjang via WITH CHECK). Admin tenant dapat membaca inquiry.
-- Idempoten — aman dijalankan ulang.

CREATE TABLE IF NOT EXISTS public.partnership_inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  organization TEXT,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.partnership_inquiries ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'partnership_inquiries'
      AND policyname = 'Publik dapat mengirim inquiry kemitraan'
  ) THEN
    CREATE POLICY "Publik dapat mengirim inquiry kemitraan"
      ON public.partnership_inquiries
      FOR INSERT
      TO anon, authenticated
      WITH CHECK (
        char_length(name) BETWEEN 1 AND 120
        AND char_length(message) BETWEEN 1 AND 2000
        AND char_length(email) BETWEEN 3 AND 254
        AND (organization IS NULL OR char_length(organization) <= 160)
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE tablename = 'partnership_inquiries'
      AND policyname = 'Admin tenant dapat membaca inquiry kemitraan'
  ) THEN
    CREATE POLICY "Admin tenant dapat membaca inquiry kemitraan"
      ON public.partnership_inquiries
      FOR SELECT
      TO authenticated
      USING (public.get_auth_user_role() IN ('kbih_admin', 'super_admin', 'petugas'));
  END IF;
END $$;

GRANT INSERT ON public.partnership_inquiries TO anon, authenticated;
GRANT SELECT ON public.partnership_inquiries TO authenticated;

COMMENT ON TABLE public.partnership_inquiries IS
  'Inquiry kemitraan dari form kontak publik /contact (insert-only untuk anon).';
